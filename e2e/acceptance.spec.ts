import { expect, test, type Page } from "@playwright/test";

/**
 * The backend's MVP acceptance scenario (job-board-backend/docs/requirements.md), as far as a browser can do it,
 * in demo mode, where every account lives in this one browser. Each numbered step says what it covers; what a
 * browser can't reach (a 21st invitation, a non-EU country) is checked by the demo API's unit tests instead.
 */

const PASSWORD = "secret-pass-1";
const PDF = { name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% acceptance\n") };
const PNG = {
  name: "logo.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"),
};

async function signUp(page: Page, kind: "company" | "seeker", email: string, name: string) {
  await page.goto(kind === "company" ? "/register?type=company" : "/register");
  if (kind === "company") await page.getByLabel("Company name").fill(name);
  else {
    await page.getByLabel("First name").fill(name);
    await page.getByLabel("Last name").fill("Example");
  }
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: kind === "company" ? "Create the company account" : "Create my account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
}

async function confirm(page: Page) {
  await page.getByRole("link", { name: "Open the email's link" }).click();
  await expect(page.getByRole("heading", { name: "Your email is confirmed" })).toBeVisible();
}

async function logIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/(me|hiring)$/);
}

async function logOut(page: Page) {
  await page.goto("/settings");
  await page.getByRole("main").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function fillJob(page: Page, title: string, { publish }: { publish: boolean }) {
  await page.goto("/hiring/jobs/new");
  await page.getByLabel("Job title").fill(title);
  await page.getByLabel("Kind of work").selectOption({ label: "Software Development" });
  await page.getByLabel("Hours and contract").selectOption("Full-time");
  await page.getByLabel("Experience needed").selectOption("Experienced");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio", { name: "Partly from home" }).click();
  await page.getByLabel("Country").selectOption({ label: "Slovenia" });
  await page.getByLabel("City").fill("Maribor");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Lowest").fill("3200");
  await page.getByLabel("Highest").fill("4100");
  await page.getByLabel(/Skills you ask for/).fill("Kotlin");
  await page.getByLabel(/Skills you ask for/).press("Enter");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("About the job").fill("## The role\nBuild things people use every day.");
  await page.getByRole("button", { name: publish ? "Publish now" : "Save as a draft" }).click();
  await expect(page).toHaveURL(/\/hiring\/jobs$/);
}

test("the backend's acceptance scenario, through the browser", async ({ page }) => {
  test.setTimeout(240_000);
  const company = "hr@drava.example";
  const seeker = "lea@example.com";
  const job = "Kotlin Developer";
  let jobPage = "";

  await test.step("1. A company signs up, can't publish until its profile is complete, adds a logo and publishes", async () => {
    await signUp(page, "company", company, "Drava Apps");
    await confirm(page);
    await logIn(page, company);
    await expect(page.getByText("One thing before you publish jobs")).toBeVisible();

    await page.goto("/hiring/jobs/new");
    await page.getByLabel("Job title").fill(job);
    for (const [label, option] of [["Kind of work", "Software Development"], ["Hours and contract", "Full-time"], ["Experience needed", "Experienced"]]) {
      await page.getByLabel(label).selectOption({ label: option });
    }
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("radio", { name: "Partly from home" }).click();
    await page.getByLabel("Country").selectOption({ label: "Slovenia" });
    await page.getByLabel("City").fill("Maribor");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByLabel("Lowest").fill("3200");
    await page.getByLabel("Highest").fill("4100");
    await page.getByLabel(/Skills you ask for/).fill("Kotlin");
    await page.getByLabel(/Skills you ask for/).press("Enter");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByLabel("About the job").fill("## The role\nBuild things people use every day.");
    // More than 60 days ahead is refused.
    const date = page.getByLabel("Last day to apply");
    const tooLate = new Date(Date.now() + 75 * 86_400_000).toISOString().slice(0, 10);
    await date.fill(tooLate);
    await page.getByRole("button", { name: "Save as a draft" }).click();
    await expect(page.getByText(/^Choose a date between tomorrow and/)).toBeVisible();
    await date.fill(new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10));
    await expect(page.getByRole("button", { name: "Publish now" })).toBeDisabled();
    await page.getByRole("button", { name: "Save as a draft" }).click();
    await expect(page.getByRole("article", { name: job }).getByText("Draft")).toBeVisible();

    await page.goto("/hiring/profile");
    await page.getByLabel("Choose a picture").setInputFiles(PNG);
    await expect(page.getByText("The logo is saved.")).toBeVisible();
    await page.getByLabel("Description").fill("Apps for small shops along the Drava.");
    await page.getByLabel("Country").selectOption({ label: "Slovenia" });
    await page.getByRole("button", { name: "Save the profile" }).click();
    await expect(page.getByText("Your company profile is saved.")).toBeVisible();

    await page.goto("/hiring/jobs");
    await page.getByRole("button", { name: `Publish ${job}` }).click();
    await page.getByRole("button", { name: "Yes, publish it" }).click();
    await expect(page.getByRole("article", { name: job }).getByText("Open", { exact: true })).toBeVisible();
    jobPage = (await page.getByRole("link", { name: `See the public page of ${job}` }).getAttribute("href")) ?? "";
    // A second job stays a draft: job seekers must never see it.
    await fillJob(page, "Secret Draft Role", { publish: false });
    await logOut(page);
  });

  await test.step("2. Anyone finds the job with each filter; drafts never show up", async () => {
    for (const query of ["q=kotlin", "country=SI", "city=Maribor", "workMode=HYBRID", "skills=Kotlin", "employmentType=FULL_TIME&experienceLevel=MID", "minSalary=3000&salaryPeriod=MONTH"]) {
      await page.goto(`/jobs?${query}`);
      // One result; on a wide screen the first result is also shown beside the list, without a link.
      await expect(page.getByRole("heading").getByRole("link", { name: job, exact: true }), query).toHaveCount(1);
    }
    await page.goto("/jobs?q=secret+draft");
    await expect(page.getByRole("heading", { name: "No jobs match all of this" })).toBeVisible();
  });

  await test.step("3. A job seeker signs up, needs a CV to apply, completes the profile, saves the job and applies once", async () => {
    await signUp(page, "seeker", seeker, "Lea");
    await confirm(page);
    await logIn(page, seeker);
    await page.goto(jobPage);
    await page.getByRole("main").getByRole("button", { name: /^Save/ }).click();
    await expect(page.getByText("Saved. You'll find it under Saved jobs.")).toBeVisible();
    await page.getByRole("main").getByRole("link", { name: "Apply" }).click();
    await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();

    await page.goto("/me/profile");
    await page.getByLabel(/What you do, in one line/).fill("Android developer");
    await page.getByRole("button", { name: "Save my details" }).click();
    await expect(page.getByText("Your details are saved.")).toBeVisible();
    const skills = page.getByRole("region", { name: "Skills" });
    await skills.getByRole("combobox").fill("Kotlin");
    await skills.getByRole("combobox").press("Enter");
    await expect(skills.getByRole("status")).toHaveText("Saved.");
    const visible = page.getByRole("switch", { name: "Companies can find my profile" });
    if (!(await visible.isChecked())) await visible.click();
    await expect(visible).toBeChecked();
    await page.getByLabel("Choose a PDF file").setInputFiles(PDF);
    await expect(page.getByText("Your CV is uploaded.")).toBeVisible();

    await page.goto("/me/saved");
    await page.getByRole("link", { name: job }).click();
    await page.getByRole("main").getByRole("link", { name: "Apply" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByLabel("Your letter (optional)").fill("Kotlin every day for five years.");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Send my application" }).click();
    await expect(page.getByRole("heading", { name: "Your application is on its way" })).toBeVisible();
    // A second application to the same job isn't offered (the backend would answer 409).
    await page.goto(jobPage);
    await expect(page.getByText(/^You applied on/)).toBeVisible();
    await logOut(page);
  });

  await test.step("4. The company opens the application, accepts, then changes its mind; the job seeker sees each step", async () => {
    await logIn(page, company);
    await page.goto("/hiring/jobs");
    await page.getByRole("article", { name: job }).getByRole("link", { name: /See who applied/ }).click();
    await page.getByRole("link", { name: /^Lea Example/ }).click();
    await expect(page.getByText("Kotlin every day for five years.")).toBeVisible();
    await page.getByRole("button", { name: "Accept" }).click();
    await expect(page.getByText(/sees that you accepted/)).toBeVisible();
    await logOut(page);

    await logIn(page, seeker);
    await page.goto("/me/applications");
    await expect(page.getByRole("article", { name: job }).getByText("Good news!")).toBeVisible();
    await logOut(page);

    await logIn(page, company);
    await page.goto("/hiring/jobs");
    await page.getByRole("article", { name: job }).getByRole("link", { name: /See who applied/ }).click();
    await page.getByRole("link", { name: /^Lea Example/ }).click();
    await page.getByRole("button", { name: "Not this time" }).click();
    await expect(page.getByText(/sees that they weren't selected/)).toBeVisible();
    await logOut(page);

    await logIn(page, seeker);
    await page.goto("/me/applications");
    await expect(page.getByRole("article", { name: job }).getByText(/They chose someone else/)).toBeVisible();
  });

  await test.step("5. The job seeker withdraws another application and applies again", async () => {
    await page.goto("/jobs/42/apply");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Skip" }).click();
    await page.getByRole("button", { name: "Send my application" }).click();
    await expect(page.getByRole("heading", { name: "Your application is on its way" })).toBeVisible();
    await page.goto("/me/applications");
    await page.getByRole("button", { name: "Withdraw your application for Java Backend Developer" }).click();
    await page.getByRole("button", { name: "Yes, withdraw it" }).click();
    await expect(page.getByRole("article", { name: "Java Backend Developer" }).getByText(/You withdrew/)).toBeVisible();
    await page.goto("/jobs/42");
    await page.getByRole("main").getByRole("link", { name: "Apply again" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Skip" }).click();
    await page.getByRole("button", { name: "Send my application" }).click();
    await expect(page.getByRole("heading", { name: "Your application is on its way" })).toBeVisible();
    await logOut(page);
  });

  await test.step("7. The company finds the public job seeker by skill, without a name, and invites them; a hidden profile stays hidden; an invitation is declined", async () => {
    await logIn(page, company);
    await page.goto("/hiring/talent?q=android&skills=Kotlin");
    await expect(page.getByRole("heading", { name: "1 person" })).toBeVisible();
    await expect(page.getByText(/Lea|Example|lea@/)).toHaveCount(0);
    await page.getByRole("link", { name: "Android developer" }).click();
    await page.getByLabel("Which job").selectOption({ label: job });
    await page.getByRole("button", { name: "Send the invitation" }).click();
    await expect(page.getByText("The invitation is sent.")).toBeVisible();
    // The same job isn't offered again for this person (the backend would answer 409).
    await expect(page.getByText("You've invited this person to all your open jobs.")).toBeVisible();

    // Marko's profile ("Data analyst" in Zagreb) is hidden.
    await page.goto("/hiring/talent?q=data+analyst&country=HR");
    await expect(page.getByRole("heading", { name: "0 people" })).toBeVisible();

    await page.goto("/hiring/talent?q=backend+developer");
    await page.getByRole("link", { name: "Backend developer" }).click();
    await page.getByLabel("Which job").selectOption({ label: job });
    await page.getByRole("button", { name: "Send the invitation" }).click();
    await expect(page.getByText("The invitation is sent.")).toBeVisible();
    await logOut(page);

    await logIn(page, "anna@jobseeker.example", "dev-password");
    await page.goto("/me/invitations");
    await page.getByRole("button", { name: `Say no to the invitation for ${job}` }).click();
    await page.getByRole("button", { name: "Yes, say no" }).click();
    await expect(page.getByText("You said no to the invitation.")).toBeVisible();
    await logOut(page);

    await logIn(page, seeker);
    await page.goto("/me/invitations");
    await expect(page.getByRole("article", { name: job })).toBeVisible();
    await logOut(page);

    await logIn(page, company);
    await page.goto("/hiring/invitations");
    await page.getByRole("radio", { name: /^Declined/ }).check({ force: true });
    const declined = page.getByRole("article", { name: job });
    await expect(declined.getByText("Declined", { exact: true })).toBeVisible();
    await expect(declined.getByText(/Anna|Novak/)).toHaveCount(0);
  });

  await test.step("6. The company deletes the job; its applicants see it as removed", async () => {
    await page.goto("/hiring/jobs");
    await page.getByRole("button", { name: `Delete ${job}` }).click();
    await page.getByRole("button", { name: "Yes, delete it" }).click();
    await expect(page.getByText("The job is deleted.")).toBeVisible();
    await logOut(page);
    await logIn(page, seeker);
    await page.goto("/me/applications");
    await expect(page.getByText("The company removed this job, so this application is closed.")).toBeVisible();
  });

  await test.step("8. Password change, forgotten password, and an account that isn't confirmed yet", async () => {
    await page.goto("/settings");
    await page.getByLabel("Current password").fill(PASSWORD);
    await page.getByLabel("New password").fill("changed-pass-2");
    await page.getByRole("button", { name: "Change the password" }).click();
    await expect(page.getByText("Your password is changed.")).toBeVisible();
    await logOut(page);

    await page.goto("/forgot-password");
    await page.getByLabel("Your email").fill(seeker);
    await page.getByRole("button", { name: "Send me a link" }).click();
    await page.getByRole("link", { name: "Open the email's link" }).click();
    await page.getByLabel("New password").fill("reset-pass-3");
    await page.getByLabel("Type it again").fill("reset-pass-3");
    await page.getByRole("button", { name: "Save the new password" }).click();
    await expect(page.getByText(/^Your password is changed/).first()).toBeVisible();
    await logIn(page, seeker, "reset-pass-3");
    await logOut(page);

    await signUp(page, "seeker", "late@example.com", "Late");
    await page.goto("/login");
    await page.getByLabel("Email").fill("late@example.com");
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByText("Please confirm your email first")).toBeVisible();
    await page.getByRole("button", { name: "Send me a new link" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  });

  await test.step("9. Each kind of account only reaches its own pages; guests are asked to log in", async () => {
    await page.goto("/hiring/jobs/new");
    await expect(page).toHaveURL(/\/login\?next=%2Fhiring%2Fjobs%2Fnew$/);
    await logIn(page, seeker, "reset-pass-3");
    await page.goto("/hiring/jobs/new");
    await expect(page.getByText("This page is for companies")).toBeVisible();
    await page.goto(`/hiring/jobs/42/edit`);
    await expect(page.getByText("This page is for companies")).toBeVisible();
  });

  await test.step("10. Deleting accounts: the job seeker's data is gone; a deleted company's jobs disappear", async () => {
    await page.goto("/settings");
    await page.getByLabel("Your password").fill("reset-pass-3");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByRole("button", { name: "Yes, delete it" }).click();
    await expect(page.getByText("Your account is deleted.")).toBeVisible();
    await page.goto("/login");
    await page.getByLabel("Email").fill(seeker);
    await page.getByLabel("Password", { exact: true }).fill("reset-pass-3");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByText("Wrong email or password.")).toBeVisible();

    await logIn(page, company);
    await fillJob(page, "Short-lived Job", { publish: true });
    await page.goto("/settings");
    await page.getByLabel("Your password").fill(PASSWORD);
    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByRole("button", { name: "Yes, delete it" }).click();
    await expect(page.getByText("Your account is deleted.")).toBeVisible();
    await page.goto("/jobs?q=short-lived");
    await expect(page.getByRole("heading", { name: "No jobs match all of this" })).toBeVisible();
    // The email can be used again.
    await signUp(page, "company", company, "Drava Apps Again");
  });

  await test.step("11. Only the 27 EU countries can be chosen, and pay is always in euros", async () => {
    await logIn(page, "hr@northwind.example", "dev-password");
    await page.goto("/hiring/profile");
    const countries = page.getByLabel("Country").locator("option");
    await expect(countries).toHaveCount(28); // "Not chosen" and the 27 member states
    await expect(countries.filter({ hasText: /^(Switzerland|Norway|United Kingdom)$/ })).toHaveCount(0);
    await page.goto("/hiring/jobs/new");
    await page.getByLabel("Job title").fill("Any");
    await page.getByLabel("Kind of work").selectOption({ index: 1 });
    await page.getByLabel("Hours and contract").selectOption({ index: 1 });
    await page.getByLabel("Experience needed").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("radio", { name: "Work from home" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByText("Pay before tax, in euros")).toBeVisible();
  });
});
