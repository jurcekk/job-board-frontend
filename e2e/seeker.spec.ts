import { expect, test, type Page } from "@playwright/test";

const PDF = { name: "marko-cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% e2e\n") };

async function logInAs(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("dev-password");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/me$/);
}

test.describe("job seeker", () => {
  test("without a CV: uploads one while applying, writes a letter, sends, and follows the application", async ({ page }) => {
    await logInAs(page, "marko@jobseeker.example");
    await expect(page.getByRole("link", { name: /Upload your CV/ })).toBeVisible();

    await page.goto("/jobs/42");
    await page.getByRole("main").getByRole("link", { name: "Apply" }).click();
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
    await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
    await page.getByLabel("Choose a PDF file").setInputFiles(PDF);
    await expect(page.getByText("marko-cv.pdf")).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();

    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await page.getByLabel("Your letter (optional)").fill("I can start in January.");
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByText("Step 3 of 3")).toBeVisible();
    // The browser's Back button goes one step back, with the letter still there.
    await page.goBack();
    await expect(page.getByLabel("Your letter (optional)")).toHaveValue("I can start in January.");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Send my application" }).click();

    await expect(page.getByRole("heading", { name: "Your application is on its way" })).toBeFocused();
    await page.getByRole("link", { name: "See your applications" }).click();
    const card = page.getByRole("article", { name: "Java Backend Developer" });
    await expect(card.getByText("Sent", { exact: true })).toBeVisible();
    await card.getByText("Your letter").click();
    await expect(card.getByText("I can start in January.")).toBeVisible();

    // The job page now says so instead of offering to apply again.
    await page.goto("/jobs/42");
    await expect(page.getByText(/^You applied on/)).toBeVisible();
  });

  test("withdraws an application and answers an invitation", async ({ page }) => {
    await logInAs(page, "anna@jobseeker.example");
    await page.goto("/me/applications");
    await page.getByRole("button", { name: "Withdraw your application for Data Engineer" }).click();
    await page.getByRole("button", { name: "Yes, withdraw it" }).click();
    await expect(page.getByRole("article", { name: "Data Engineer" }).getByText(/You withdrew this application/)).toBeVisible();

    await page.goto("/me/invitations");
    await page.getByRole("button", { name: "Say no to the invitation for Java Backend Developer" }).click();
    await page.getByRole("button", { name: "Yes, say no" }).click();
    await expect(page.getByRole("article", { name: "Java Backend Developer" }).getByText("Declined")).toBeVisible();
  });

  test("keeps the profile up to date", async ({ page }) => {
    await logInAs(page, "anna@jobseeker.example");
    await page.goto("/me/profile");
    await page.getByRole("region", { name: "Education" }).getByRole("button", { name: "Add a school" }).click();
    const dialog = page.getByRole("dialog", { name: "Add a school" });
    await dialog.getByLabel("School or course").fill("Night school");
    await dialog.getByLabel("Started: month").selectOption("September");
    await dialog.getByLabel("Started: year").selectOption("2020");
    await dialog.getByRole("checkbox", { name: "I'm still studying here" }).click();
    await dialog.getByLabel("Ended: month").selectOption("June");
    await dialog.getByLabel("Ended: year").selectOption("2022");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("September 2020 – June 2022")).toBeVisible();

    await page.getByRole("switch", { name: "Companies can find my profile" }).click();
    await expect(page.getByText("Companies can't find your profile any more.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("switch", { name: "Companies can find my profile" })).not.toBeChecked();
    await expect(page.getByText("Night school")).toBeVisible();
  });
});
