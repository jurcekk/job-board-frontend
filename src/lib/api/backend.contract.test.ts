import { beforeAll, describe, expect, it } from "vitest";
import { api } from "@/lib/api/endpoints";
import { API_BASE, IS_DEMO } from "@/lib/config";
import { useSessionStore } from "@/stores/session";

/**
 * Checks the running backend's answers against our schemas (npm run test:contract), so the frontend and the demo
 * data can't drift from the real API. Every api.* call parses its answer, so a call that resolves is a pass.
 * Only reads: logging in changes nothing, and applications are opened only when the company has already seen them,
 * because opening a new one marks it as seen.
 */

const PASSWORD = "dev-password";

async function logIn(email: string) {
  const { accessToken } = await api.login({ email, password: PASSWORD });
  return useSessionStore.getState().logIn(accessToken);
}

beforeAll(async () => {
  expect(IS_DEMO, "the contract test needs the real API, not demo mode").toBe(false);
  const reachable = await fetch(`${API_BASE}/categories`).then((response) => response.ok, () => false);
  if (!reachable) throw new Error(`Start the backend first: nothing answers at ${API_BASE}.`);
});

describe("public endpoints", () => {
  it("job search, a job, its company and the company's jobs", async () => {
    const page = await api.searchJobs({ size: 5 });
    expect(page.content.length).toBeGreaterThan(0);
    const job = await api.job(page.content[0].id);
    const company = await api.company(job.company.id);
    expect(company).not.toHaveProperty("email");
    await api.companyJobs(company.id);
    await api.searchJobs({ q: "developer", country: "DE", minSalary: 3000, salaryPeriod: "MONTH", sort: "SALARY" });
  });

  it("reference lists and skill suggestions", async () => {
    expect(await api.categories()).toHaveLength(16);
    expect(await api.industries()).toHaveLength(15);
    await api.skills("ja");
  });

  it("errors are problem details we can read", async () => {
    await expect(api.job(999_999_999)).rejects.toMatchObject({ status: 404 });
    await expect(api.searchJobs({ minSalary: 10 })).rejects.toMatchObject({ status: 400 });
    await expect(api.login({ email: "anna@jobseeker.example", password: "wrong-password" })).rejects.toMatchObject({
      status: 401, message: "Wrong email or password.",
    });
  });
});

describe("as a job seeker", () => {
  it("profile, applications, saved jobs and invitations", async () => {
    await logIn("anna@jobseeker.example");
    const profile = await api.myProfile();
    expect(profile.email).toBe("anna@jobseeker.example");
    await api.myApplications();
    await api.savedJobs();
    await api.myInvitations();
  });

  it("a private profile", async () => {
    await logIn("marko@jobseeker.example");
    expect((await api.myProfile()).profilePublic).toBe(false);
    await expect(api.myCompany()).rejects.toMatchObject({ status: 403 });
  });
});

describe("as a company", () => {
  it("profile, jobs, applicants, talent and invitations", async () => {
    await logIn("hr@northwind.example");
    await api.myCompany();
    const jobs = await api.myJobs();
    for (const job of jobs.slice(0, 5)) {
      for (const applicant of await api.applicants(job.id)) {
        if (applicant.status !== "APPLIED") await api.openApplication(applicant.id);
      }
    }
    const talent = await api.searchTalent({ size: 5 });
    if (talent.content[0]) {
      const person = await api.talent(talent.content[0].publicId);
      expect(person).not.toHaveProperty("email");
      expect(person).not.toHaveProperty("firstName");
    }
    await api.sentInvitations();
  });
});
