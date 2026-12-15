import { expect, test, type Page } from "@playwright/test";

async function logInAsCompany(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "As a company" }).click();
  await expect(page).toHaveURL(/\/hiring$/);
}

test.describe("company", () => {
  test("posts a job in four steps, and job seekers can find it", async ({ page }) => {
    await logInAsCompany(page);
    await page.getByRole("main").getByRole("link", { name: "Post a job" }).click();
    await expect(page.getByText("Step 1 of 4")).toBeVisible();

    await page.getByLabel("Job title").fill("Night shift baker");
    await page.getByLabel("Kind of work").selectOption({ index: 1 });
    await page.getByLabel("Hours and contract").selectOption("Part-time");
    await page.getByLabel("Experience needed").selectOption("Entry level");
    await page.getByRole("button", { name: "Next" }).click();

    await page.getByRole("radio", { name: "At the workplace" }).click();
    await page.getByLabel("City").fill("Hamburg");
    await page.getByRole("button", { name: "Next" }).click();

    await page.getByRole("radio", { name: "per hour" }).check({ force: true });
    await page.getByLabel("Lowest").fill("16");
    await page.getByLabel("Highest").fill("19.5");
    await page.getByRole("button", { name: "Next" }).click();

    // A refresh in the middle loses nothing.
    await page.reload();
    await expect(page.getByText(/^We kept what you typed/)).toBeVisible();
    await expect(page.getByText("Step 4 of 4")).toBeVisible();

    await page.getByRole("button", { name: "Start from an example" }).click();
    await page.getByRole("button", { name: "Publish now" }).click();
    await expect(page).toHaveURL(/\/hiring\/jobs$/);
    await expect(page.getByText("The job is published. Job seekers can find it now.")).toBeVisible();
    await expect(page.getByRole("article", { name: "Night shift baker" }).getByText("Open")).toBeVisible();

    await page.goto("/jobs?q=baker");
    await expect(page.getByRole("article").first()).toContainText("Night shift baker");
    await expect(page.getByRole("article").first()).toContainText("€16 – €19.50");
  });

  test("opens an application, answers it, and the applicant sees the answer", async ({ page }) => {
    await logInAsCompany(page);
    await page.goto("/hiring/jobs/42/applicants");
    await page.getByRole("link", { name: /^Jonas/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Jonas");
    await expect(page.getByText("Opened", { exact: true })).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download the CV" }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
    await page.getByRole("button", { name: "Accept" }).click();
    await expect(page.getByText(/sees that you accepted/)).toBeVisible();

    await page.getByRole("link", { name: "Back to the applicants" }).click();
    await expect(page.getByRole("link", { name: /^Jonas/ })).toContainText("Accepted");
  });

  test("closes a job, opens it again, and keeps the profile up to date", async ({ page }) => {
    await logInAsCompany(page);
    await page.goto("/hiring/jobs");
    const job = page.locator("article", { has: page.locator("#job-72") });
    await job.getByRole("button", { name: /^Close/ }).click();
    await page.getByRole("button", { name: "Yes, close it" }).click();
    await expect(job.getByText("Closed", { exact: true })).toBeVisible();
    await job.getByRole("button", { name: /^Open again/ }).click();
    await page.getByRole("button", { name: "Yes, open it" }).click();
    await expect(job.getByText("Open", { exact: true })).toBeVisible();

    await page.goto("/hiring/profile");
    await page.getByLabel("Description").fill("We build booking software for hotels.\n\nTwelve people in Berlin.");
    await page.getByRole("button", { name: "Save the profile" }).click();
    await expect(page.getByText("Your company profile is saved.")).toBeVisible();
    await page.getByRole("link", { name: "See your public page" }).click();
    await expect(page.getByText("Twelve people in Berlin.")).toBeVisible();
  });
});
