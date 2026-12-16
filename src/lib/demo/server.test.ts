import { describe, expect, it } from "vitest";
import { api } from "@/lib/api/endpoints";
import { jobRequest, type JobRequest } from "@/lib/api/requests";
import { addDays, today } from "@/lib/dates";
import { DEMO_PASSWORD } from "@/lib/demo/seed";
import { demoFetch, demoInbox } from "@/lib/demo/server";
import { loadCookies, loadDemo, resetDemo, saveCookies, saveDemo } from "@/lib/demo/store";
import { logOut } from "@/features/auth/log-out";
import { logInAs } from "@/test/render";
import { fakePdf, hugeFile, pdfFile, pngFile } from "@/test/files";

/** The demo API must follow the backend's rules: these are the acceptance scenario's checks, step by step. */

const rejects = (promise: Promise<unknown>, status: number, message?: string | RegExp) =>
  expect(promise).rejects.toMatchObject({ status, ...(message && { message: expect.stringMatching(message) }) });

const newJob = (overrides: Partial<JobRequest> = {}): JobRequest =>
  jobRequest.parse({
    title: "Night Baker", description: "## The role\nBake bread.", workMode: "ON_SITE", employmentType: "FULL_TIME",
    experienceLevel: "JUNIOR", categoryId: 16, skills: ["baking", "Teamwork"],
    salary: { min: 2500, max: 3100, currency: "EUR", period: "MONTH" }, city: "Graz", country: "AT",
    expirationDate: addDays(today(), 30), ...overrides,
  });

/** Logs in as the company that posted a sample job. Every sample account uses the same password. */
async function logInAsOwnerOf(jobId: number) {
  const db = loadDemo();
  const companyId = db.jobs.find((job) => job.id === jobId)!.companyId;
  return logInAs(db.accounts.find((account) => account.id === companyId)!.email);
}

async function registerAndVerify(kind: "user" | "company", email: string) {
  if (kind === "user") await api.registerUser({ email, password: "secret-123", firstName: "Eva", lastName: "Kranjc" });
  else await api.registerCompany({ email, password: "secret-123", name: "Bakery Graz" });
  await api.verifyEmail(demoInbox(email)!.token);
  return logInAs(email, "secret-123");
}

describe("accounts", () => {
  it("needs a verified email before login, and can send a new link", async () => {
    await api.registerUser({ email: "Eva@Example.com", password: "secret-123", firstName: "Eva", lastName: "K" });
    await rejects(api.login({ email: "eva@example.com", password: "secret-123" }), 403, /Verify your email/);
    await rejects(api.registerUser({ email: "eva@example.com", password: "secret-123", firstName: "E", lastName: "K" }), 409);

    const first = demoInbox("eva@example.com")!.token;
    await api.resendVerification("eva@example.com");
    await rejects(api.verifyEmail(first), 400, /invalid, has expired or has already been used/);
    await api.verifyEmail(demoInbox("eva@example.com")!.token);
    expect((await api.login({ email: "EVA@example.com", password: "secret-123" })).email).toBe("eva@example.com");
  });

  it("refuses a wrong password without saying which part was wrong", async () => {
    await rejects(api.login({ email: "anna@jobseeker.example", password: "nope" }), 401, "Wrong email or password.");
    await rejects(api.login({ email: "nobody@x.eu", password: DEMO_PASSWORD }), 401, "Wrong email or password.");
  });

  it("resets and changes passwords", async () => {
    await api.forgotPassword("nobody@x.eu"); // same answer whether or not the address exists
    expect(demoInbox("nobody@x.eu")).toBeNull();

    await api.forgotPassword("marko@jobseeker.example");
    const token = demoInbox("marko@jobseeker.example")!.token;
    await api.resetPassword({ token, newPassword: "brand-new-1" });
    await rejects(api.resetPassword({ token, newPassword: "again-again" }), 400);
    await logInAs("marko@jobseeker.example", "brand-new-1");

    await rejects(api.changePassword({ currentPassword: "wrong", newPassword: "another-1" }), 400, "The current password is wrong.");
    await api.changePassword({ currentPassword: "brand-new-1", newPassword: "another-1" });
    await logInAs("marko@jobseeker.example", "another-1");
  });

  it("answers 400 with every invalid field", async () => {
    const response = await demoFetch("http://api.test/api/v1/auth/register/user", {
      method: "POST", body: JSON.stringify({ email: "x", password: "1" }),
    });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.errors.map((error: { field: string }) => error.field).sort()).toEqual(["email", "firstName", "lastName", "password"]);
  });
});

describe("access rules", () => {
  it("answers 401 without a login, 403 for the wrong role, and 404 for unknown paths", async () => {
    await rejects(api.myProfile(), 401);
    await logInAs("seeker");
    await rejects(api.createJob(newJob()), 403);
    await rejects(api.myCompany(), 403);
    expect((await demoFetch("http://api.test/api/v1/nothing")).status).toBe(404);
  });

  it("deletes the login cookies with the account", async () => {
    await logInAs("marko@jobseeker.example");
    await api.deleteAccount(DEMO_PASSWORD);
    expect(loadCookies()).toEqual({ access: null, refresh: null });
    await rejects(api.account(), 401);
  });

  it("refuses a login cookie that no longer works, even on public pages, and drops it", async () => {
    await logInAs("seeker");
    const db = loadDemo();
    db.sessions[0].accessExpiresAt = new Date(Date.now() - 1000).toISOString();
    saveDemo(db);
    expect((await demoFetch("http://api.test/api/v1/jobs")).status).toBe(401);
    expect((await demoFetch("http://api.test/api/v1/jobs")).status).toBe(200);
  });

  it("renews a login once per refresh token, and ends it when an old one comes back", async () => {
    await logInAs("seeker");
    const copied = loadCookies();
    expect((await demoFetch("http://api.test/api/v1/auth/refresh", { method: "POST" })).status).toBe(204);
    expect(loadCookies().refresh).not.toBe(copied.refresh);
    await api.account();

    saveCookies(copied);
    expect((await demoFetch("http://api.test/api/v1/auth/refresh", { method: "POST" })).status).toBe(401);
    expect(loadCookies()).toEqual({ access: null, refresh: null });
    expect(loadDemo().sessions[0].endedAt).not.toBeNull();
  });

  it("logs out other devices when the password changes, and every device after a reset", async () => {
    await logInAs("seeker");
    const laptop = loadCookies();
    await logInAs("seeker");
    await api.changePassword({ currentPassword: DEMO_PASSWORD, newPassword: "new-password-1" });
    await api.account(); // this device stays logged in
    saveCookies(laptop);
    await rejects(api.account(), 401);

    await logInAs("seeker", "new-password-1");
    await api.forgotPassword("anna@jobseeker.example");
    await api.resetPassword({ token: demoInbox("anna@jobseeker.example")!.token, newPassword: "new-password-2" });
    await rejects(api.account(), 401);
  });

  it("logs out", async () => {
    await logInAs("company");
    await api.logout();
    expect(loadCookies()).toEqual({ access: null, refresh: null });
    expect(loadDemo().sessions.every((row) => row.endedAt)).toBe(true);
  });
});

describe("job search", () => {
  it("shows only open jobs, newest first, in pages", async () => {
    const page = await api.searchJobs({ size: 5 });
    expect(page.content).toHaveLength(5);
    expect(page.totalElements).toBeGreaterThan(50);
    expect(page.content.every((job) => job.status === "PUBLISHED" && job.expirationDate >= today())).toBe(true);
    const dates = page.content.map((job) => job.publishedAt!);
    expect(dates).toEqual([...dates].sort().reverse());
    expect((await api.searchJobs({ size: 5, page: 1 })).content[0].id).not.toBe(page.content[0].id);
  });

  it("combines every filter", async () => {
    const { content } = await api.searchJobs({ q: "patients", country: "ES", workMode: "ON_SITE", size: 50 });
    expect(content.length).toBeGreaterThan(0);
    expect(content.every((job) => job.country === "ES" && job.workMode === "ON_SITE")).toBe(true);

    const java = await api.searchJobs({ skills: ["java", "SQL"], size: 50 });
    expect(java.content.length).toBeGreaterThan(0);
    for (const { id } of java.content) expect((await api.job(id)).skills).toEqual(expect.arrayContaining(["Java", "SQL"]));

    const city = await api.searchJobs({ city: "berlin", experienceLevel: "LEAD", size: 50 });
    expect(city.content.every((job) => job.city === "Berlin" && job.experienceLevel === "LEAD")).toBe(true);
  });

  it("compares pay per year, whatever period a job uses", async () => {
    const { content } = await api.searchJobs({ minSalary: 6000, salaryPeriod: "MONTH", size: 50 });
    const perYear = { HOUR: 2080, MONTH: 12, YEAR: 1 } as const;
    expect(content.every(({ salary }) => salary.max * perYear[salary.period] >= 72000)).toBe(true);

    const bySalary = await api.searchJobs({ sort: "SALARY", size: 10 });
    const yearly = bySalary.content.map(({ salary }) => salary.max * perYear[salary.period]);
    expect(yearly).toEqual([...yearly].sort((a, b) => b - a));

    await rejects(api.searchJobs({ minSalary: 10 }), 400, /together with minSalary/);
    await rejects(api.searchJobs({ country: "US" }), 400);
  });

  it("finds accents and capitals the way the database does", async () => {
    const { content } = await api.searchJobs({ q: "LUMIERE" });
    expect(content.some((job) => job.company.name === "Lumière Finance")).toBe(true);
  });

  it("has the reference lists and skill suggestions", async () => {
    expect(await api.categories()).toHaveLength(16);
    expect(await api.industries()).toHaveLength(15);
    expect((await api.skills("ja")).map(({ name }) => name)).toEqual(["Java"]);
  });
});

describe("a company's jobs", () => {
  it("drafts, publishes, closes, reopens and removes a job", async () => {
    await registerAndVerify("company", "bake@graz.at");
    const draft = await api.createJob(newJob());
    expect(draft).toMatchObject({ status: "DRAFT", publishedAt: null, skills: ["baking", "Teamwork"] });

    // A job seeker can't see a draft; its own company can.
    await logOut();
    await rejects(api.job(draft.id), 404);
    await logInAs("bake@graz.at", "secret-123");
    expect((await api.job(draft.id)).title).toBe("Night Baker");

    await rejects(api.publishJob(draft.id), 409, /country and description/);
    await api.updateMyCompany({
      name: "Bakery Graz", description: "Bread since 1890.", websiteUrl: null, industryId: 5, companySize: "S_11_50",
      city: "Graz", country: "AT",
    });
    const published = await api.publishJob(draft.id);
    expect(published.status).toBe("PUBLISHED");
    await rejects(api.publishJob(draft.id), 409, "This job is already published.");
    expect((await api.searchJobs({ q: "Night Baker" })).totalElements).toBe(1);

    expect((await api.closeJob(draft.id)).status).toBe("CLOSED");
    await rejects(api.closeJob(draft.id), 409, "Only a published job can be closed.");
    expect((await api.searchJobs({ q: "Night Baker" })).totalElements).toBe(0);
    const reopened = await api.publishJob(draft.id);
    expect(reopened.publishedAt).toBe(published.publishedAt); // keeps its first date

    await api.deleteJob(draft.id);
    await rejects(api.job(draft.id), 404);
    expect((await api.myJobs()).some((job) => job.id === draft.id)).toBe(false);
  });

  it("keeps the expiration date between tomorrow and 60 days ahead", async () => {
    await logInAs("company");
    await rejects(api.createJob(newJob({ expirationDate: addDays(today(), 61) })), 400, /must be between/);
    await rejects(api.createJob(newJob({ expirationDate: today() })), 400);
    await rejects(api.createJob(newJob({ categoryId: 999 })), 400, "Unknown category: 999.");
    const job = await api.createJob(newJob({ expirationDate: addDays(today(), 60), skills: ["JAVA"] }));
    expect(job.skills).toEqual(["Java"]); // an existing skill, whatever its capitals
  });

  it("can't touch another company's job", async () => {
    await logInAs("company");
    const theirs = (await api.searchJobs({ q: "Truck Driver" })).content[0];
    await rejects(api.updateJob(theirs.id, newJob()), 404);
    await rejects(api.deleteJob(theirs.id), 404);
    await rejects(api.applicants(theirs.id), 404);
  });

  it("stores a logo and refuses files that only pretend to be one", async () => {
    await logInAs("company");
    expect(await api.uploadLogo(pngFile())).toMatchObject({ filename: "logo.png", contentType: "image/png" });
    expect((await api.myCompany()).logoUrl).toMatch(/^data:image\/png;base64,/);
    await rejects(api.uploadLogo(fakePdf()), 415, "The logo must be a PNG, JPEG, WebP file.");
    await rejects(api.uploadLogo(hugeFile(2, "big.png")), 413, "The logo can be at most 2 MB.");
    await api.deleteLogo();
    expect((await api.myCompany()).logoUrl).toBeNull();
  });
});

describe("applying", () => {
  it("needs a CV, allows one application per job, and can be withdrawn and sent again", async () => {
    await registerAndVerify("user", "eva@example.com");
    const job = (await api.searchJobs({ q: "Wind Turbine" })).content[0];
    await rejects(api.apply(job.id, { coverLetter: null }), 409, "Upload your CV before applying.");

    await rejects(api.uploadCv(fakePdf()), 415, "The CV must be a PDF file.");
    await rejects(api.uploadCv(hugeFile(5)), 413, "The CV can be at most 5 MB.");
    await api.uploadCv(pdfFile("Eva CV.pdf"));
    expect((await api.downloadMyCv()).filename).toBe("Eva CV.pdf");

    const sent = await api.apply(job.id, { coverLetter: "  Hello!  " });
    expect(sent).toMatchObject({ status: "APPLIED", coverLetter: "Hello!", job: { id: job.id, removed: false } });
    await rejects(api.apply(job.id, { coverLetter: null }), 409, "You've already applied to this job.");

    expect((await api.withdraw(sent.id)).status).toBe("WITHDRAWN");
    await rejects(api.withdraw(sent.id), 409, /still being considered/);
    const again = await api.apply(job.id, { coverLetter: null });
    expect(again).toMatchObject({ id: sent.id, status: "APPLIED" });
    expect((await api.myApplications())[0].id).toBe(sent.id);
  });

  it("keeps the CV an application was sent with, even after a new upload", async () => {
    await logInAs("seeker");
    const before = (await api.myApplications())[0].cv.filename;
    await api.uploadCv(pdfFile("Newer CV.pdf"));
    expect((await api.myApplications())[0].cv.filename).toBe(before);
    expect((await api.myProfile()).cv?.filename).toBe("Newer CV.pdf");
  });

  it("can't apply to a closed, expired or unknown job", async () => {
    await logInAs("seeker");
    const closed = loadDemo().jobs.find((job) => job.status === "CLOSED")!;
    const expired = loadDemo().jobs.find((job) => job.expirationDate < today())!;
    await rejects(api.apply(closed.id, { coverLetter: null }), 404);
    await rejects(api.apply(expired.id, { coverLetter: null }), 404);
    await rejects(api.apply(99999, { coverLetter: null }), 404);
  });

  it("shows a removed job as removed, with its company", async () => {
    await logInAs("seeker");
    const removed = (await api.myApplications()).find(({ job }) => job.removed)!;
    expect(removed.job).toEqual({ id: null, title: null, removed: true, company: expect.objectContaining({ name: "Canal Data" }) });
  });
});

describe("reviewing applications", () => {
  it("marks an application as seen when opened, then accepts or rejects it", async () => {
    const waiting = loadDemo().applications.find((row) => row.status === "APPLIED")!;
    await logInAsOwnerOf(waiting.jobId);
    const fresh = (await api.applicants(waiting.jobId)).find((row) => row.status === "APPLIED")!;

    const opened = await api.openApplication(fresh.id);
    expect(opened).toMatchObject({ status: "REVIEWED", reviewedAt: expect.any(String) });
    expect(opened.applicant.email).toMatch(/@jobseeker\.example$/);
    expect((await api.downloadApplicationCv(fresh.id)).blob.size).toBeGreaterThan(0);

    expect((await api.decide(fresh.id, "ACCEPTED")).status).toBe("ACCEPTED");
    expect((await api.decide(fresh.id, "REJECTED")).status).toBe("REJECTED");
    expect((await api.openApplication(fresh.id)).status).toBe("REJECTED"); // opening again changes nothing
  });

  it("hides withdrawn applications from the company", async () => {
    await logInAs("seeker");
    const mine = (await api.myApplications()).find((row) => row.status === "REVIEWED" && !row.job.removed)!;
    await api.withdraw(mine.id);
    await logInAsOwnerOf(mine.job.id!);
    await rejects(api.openApplication(mine.id), 404);
  });
});

describe("saved jobs", () => {
  it("saves and removes open jobs; repeating either changes nothing", async () => {
    await logInAs("seeker");
    const job = (await api.searchJobs({ q: "Nurse" })).content[0];
    await api.saveJob(job.id);
    await api.saveJob(job.id);
    expect((await api.savedJobs()).filter((row) => row.job.id === job.id)).toHaveLength(1);
    await api.unsaveJob(job.id);
    await api.unsaveJob(job.id);
    expect((await api.savedJobs()).some((row) => row.job.id === job.id)).toBe(false);
    const closed = loadDemo().jobs.find((row) => row.status === "CLOSED")!;
    await rejects(api.saveJob(closed.id), 404);
  });
});

describe("talent search and invitations", () => {
  it("finds public profiles only, and never their names or contacts", async () => {
    await logInAs("company");
    const { content } = await api.searchTalent({ skills: ["java"] });
    expect(content.length).toBeGreaterThan(0);
    for (const person of content) {
      expect(Object.keys(person).sort()).toEqual(["city", "country", "headline", "publicId", "skills"]);
    }
    expect((await api.searchTalent({ q: "Data analyst" })).totalElements).toBe(0); // Marko is private

    const profile = await api.talent(content[0].publicId);
    expect(profile).not.toHaveProperty("firstName");
    expect(profile).not.toHaveProperty("email");
    expect(JSON.stringify(profile)).not.toMatch(/Novak|Weber|@/);
  });

  it("invites once per job and reveals the person only after they apply", async () => {
    await logInAs("company");
    const sofia = (await api.searchTalent({ q: "First job" })).content[0];
    const touched = new Set<number>();
    const sofiaId = loadDemo().users.find((user) => user.publicId === sofia.publicId)!.accountId;
    for (const row of [...loadDemo().invitations, ...loadDemo().applications]) if (row.userId === sofiaId) touched.add(row.jobId);
    const job = (await api.myJobs()).find(
      (row) => row.status === "PUBLISHED" && row.expirationDate > today() && !touched.has(row.id),
    )!;

    const sent = await api.invite(sofia.publicId, { jobId: job.id, message: "Come and see us!" });
    expect(sent).toMatchObject({ status: "PENDING", applicationId: null });
    await rejects(api.invite(sofia.publicId, { jobId: job.id, message: null }), 409, /already been invited/);
    const someoneElses = (await api.searchJobs({ q: "Truck Driver" })).content[0];
    await rejects(api.invite(sofia.publicId, { jobId: someoneElses.id, message: null }), 404, /among your public jobs/);

    await logInAs("sofia@jobseeker.example");
    const invitation = (await api.myInvitations()).find((row) => row.id === sent.id)!;
    expect(invitation).toMatchObject({ message: "Come and see us!", job: { id: job.id } });
    await api.apply(job.id, { coverLetter: null });
    expect((await api.myInvitations()).find((row) => row.id === sent.id)?.status).toBe("APPLIED");
    await rejects(api.declineInvitation(sent.id), 409, "This invitation has already been answered.");

    await logInAs("company");
    const answered = (await api.sentInvitations()).find((row) => row.id === sent.id)!;
    expect(answered.applicationId).toEqual(expect.any(Number));
  });

  it("stops at 20 invitations a day", async () => {
    const session = await logInAs("company");
    const db = loadDemo();
    const ownJob = db.jobs.find((job) => job.companyId === session.accountId && job.status === "PUBLISHED")!;
    for (let i = 0; i < 20; i++) {
      db.invitations.push({
        id: db.nextId++, jobId: ownJob.id, userId: -i, message: null, status: "PENDING",
        createdAt: new Date().toISOString(), respondedAt: null,
      });
    }
    saveDemo(db);
    const someone = (await api.searchTalent({ size: 1 })).content[0];
    await rejects(api.invite(someone.publicId, { jobId: ownJob.id, message: null }), 429, /at most 20 invitations a day/);
  });

  it("lets a candidate decline and keeps them anonymous", async () => {
    await logInAs("seeker");
    const pending = (await api.myInvitations()).find((row) => row.status === "PENDING")!;
    expect((await api.declineInvitation(pending.id)).status).toBe("DECLINED");
    await logInAs("company");
    const declined = (await api.sentInvitations()).find((row) => row.id === pending.id)!;
    expect(declined).toMatchObject({ status: "DECLINED", applicationId: null });
  });
});

describe("profiles", () => {
  it("edits a job seeker's profile, skills and history", async () => {
    await logInAs("seeker");
    const profile = await api.updateMyProfile({
      firstName: "Anna", lastName: "Novak", headline: "Java developer", bio: null, phone: "+386 1 234 5678",
      city: "Maribor", country: "SI", profilePublic: false,
    });
    expect(profile).toMatchObject({ city: "Maribor", phone: "+386 1 234 5678", profilePublic: false });
    expect((await api.updateMySkills(["sql", "Kotlin ", "Rust"])).skills).toEqual(["Kotlin", "Rust", "SQL"]);

    const added = await api.addExperience({ jobTitle: "Mentor", companyName: "Code Club", startDate: "2023-01-01", endDate: null, description: null });
    expect((await api.myProfile()).experiences[0].id).toBe(added.id); // newest first
    await api.updateExperience(added.id, { ...added, jobTitle: "Lead mentor" });
    await api.deleteExperience(added.id);
    await rejects(api.deleteExperience(added.id), 404, `Work experience ${added.id} not found.`);

    const school = await api.addEducation({ school: "Evening school", degree: null, fieldOfStudy: null, startDate: "2024-09-01", endDate: null });
    await api.deleteEducation(school.id);
    await api.deleteMyCv();
    await rejects(api.downloadMyCv(), 404, "You haven't uploaded a CV.");
  });

  it("shows a company's public page without its email", async () => {
    const job = (await api.searchJobs({ q: "Truck Driver" })).content[0];
    const page = await api.company(job.company.id);
    expect(page).not.toHaveProperty("email");
    expect(page.name).toBe("Alpska Logistika");
    expect((await api.companyJobs(job.company.id)).length).toBeGreaterThan(0);
  });
});

describe("deleting accounts", () => {
  it("erases a job seeker completely", async () => {
    await logInAs("seeker");
    await rejects(api.deleteAccount("wrong"), 400, "The password is wrong.");
    await api.deleteAccount(DEMO_PASSWORD);
    const db = loadDemo();
    expect(db.accounts.some((row) => row.email === "anna@jobseeker.example")).toBe(false);
    expect(db.applications.some((row) => row.userId === 11)).toBe(false);
  });

  it("hides a company and its jobs; applicants see the job as removed; the email can be used again", async () => {
    const jonas = loadDemo().accounts.find((account) => account.email === "jonas@jobseeker.example")!;
    const appliedTo = loadDemo().applications.find((row) => row.userId === jonas.id)!.jobId;
    const owner = await logInAsOwnerOf(appliedTo);
    const companyName = (await api.myCompany()).name;
    const ownerEmail = loadDemo().accounts.find((account) => account.id === owner.accountId)!.email;
    const jobs = await api.myJobs();
    await api.deleteAccount(DEMO_PASSWORD);
    await logOut();
    await rejects(api.company(jobs[0].company.id), 404);
    expect((await api.searchJobs({ q: companyName })).totalElements).toBe(0);

    await logInAs("jonas@jobseeker.example");
    const affected = (await api.myApplications()).filter(({ job }) => job.company.name === companyName);
    expect(affected.length).toBeGreaterThan(0);
    expect(affected.every(({ job }) => job.removed && job.id === null)).toBe(true);
    await logOut();
    await api.registerCompany({ email: ownerEmail, password: "secret-123", name: "Second try" });
  });
});

describe("demo storage", () => {
  it("starts over with fresh sample data", async () => {
    await logInAs("seeker");
    await api.deleteAccount(DEMO_PASSWORD);
    resetDemo();
    await logInAs("seeker");
  });
});
