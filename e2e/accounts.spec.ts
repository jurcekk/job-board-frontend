import { expect, test } from "@playwright/test";

test.describe("accounts", () => {
  test("sign up, confirm the email, log in, change the password, delete the account", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("First name").fill("Eva");
    await page.getByLabel("Last name").fill("Kranjc");
    await page.getByLabel("Email").fill("eva@example.com");
    await page.getByLabel("Password", { exact: true }).fill("secret-123");
    await page.getByRole("button", { name: "Create my account" }).click();

    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await page.getByRole("link", { name: "Open the email's link" }).click();
    await expect(page.getByRole("heading", { name: "Your email is confirmed" })).toBeVisible();
    await page.getByRole("link", { name: "Log in" }).last().click();

    await page.getByLabel("Email").fill("eva@example.com");
    await page.getByLabel("Password", { exact: true }).fill("secret-123");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/me$/);

    await page.goto("/settings");
    await page.getByLabel("Current password").fill("secret-123");
    await page.getByLabel("New password").fill("another-secret-4");
    await page.getByRole("button", { name: "Change the password" }).click();
    await expect(page.getByText("Your password is changed.")).toBeVisible();

    await page.getByLabel("Your password").fill("another-secret-4");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByRole("button", { name: "Yes, delete it" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("Your account is deleted.")).toBeVisible();

    await page.goto("/login");
    await page.getByLabel("Email").fill("eva@example.com");
    await page.getByLabel("Password", { exact: true }).fill("another-secret-4");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByText("Wrong email or password.")).toBeVisible();
  });

  test("forgot password: a link, a new password, and logging in with it", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Forgot your password?" }).click();
    await page.getByLabel("Your email").fill("marko@jobseeker.example");
    await page.getByRole("button", { name: "Send me a link" }).click();
    await page.getByRole("link", { name: "Open the email's link" }).click();
    await page.getByLabel("New password").fill("brand-new-pass");
    await page.getByLabel("Type it again").fill("brand-new-pass");
    await page.getByRole("button", { name: "Save the new password" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("Email").fill("marko@jobseeker.example");
    await page.getByLabel("Password", { exact: true }).fill("brand-new-pass");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/me$/);
  });

  test("logging out from a page that needs a login goes home", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "As a company" }).click();
    await expect(page).toHaveURL(/\/hiring$/);
    await page.goto("/settings");
    await page.getByRole("main").getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login\?next=%2Fsettings$/);
  });
});
