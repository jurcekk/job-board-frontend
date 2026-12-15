import { expect, test, type Page } from "@playwright/test";

async function logInWithShortcut(page: Page, who: "As a company" | "As a job seeker") {
  await page.goto("/login");
  await page.getByRole("button", { name: who }).click();
  await expect(page).toHaveURL(who === "As a company" ? /\/hiring$/ : /\/me$/);
}

test("a company finds a person, invites them, and sees them apply", async ({ page }) => {
  await logInWithShortcut(page, "As a company");
  await page.getByRole("main").getByRole("link", { name: "Find people" }).click();
  await page.getByLabel("Skills").fill("Spring Boot");
  await page.getByLabel("Skills").press("Enter");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/skills=Spring\+Boot/);
  await expect(page.getByRole("heading", { name: "1 person" })).toBeVisible();
  await page.getByRole("link", { name: "Backend developer" }).click();

  const invite = page.getByRole("complementary", { name: "Invite to apply" });
  await expect(invite.getByText(/^Java Backend Developer: waiting for an answer/)).toBeVisible();
  await invite.getByLabel("Which job").selectOption("72");
  await invite.getByLabel(/A personal message/).fill("We'd love to have you on the team.");
  await invite.getByRole("button", { name: "Send the invitation" }).click();
  await expect(page.getByText("The invitation is sent.")).toBeVisible();

  // The demo keeps everyone's data in this browser, so the job seeker can log in right here.
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await logInWithShortcut(page, "As a job seeker");
  await expect(page.getByText("2 new invitations")).toBeVisible();
  await page.goto("/me/invitations");
  const invitation = page.getByRole("article").filter({ hasText: "We'd love to have you on the team." });
  await invitation.getByRole("link", { name: "Apply" }).click();
  await expect(page).toHaveURL(/\/jobs\/72\/apply$/);
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("button", { name: "Send my application" }).click();
  await expect(page.getByRole("heading", { name: "Your application is on its way" })).toBeVisible();

  await page.goto("/me/invitations");
  await expect(page.getByRole("article").filter({ hasText: "We'd love to have you on the team." }).getByText("Applied")).toBeVisible();

  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await logInWithShortcut(page, "As a company");
  await page.goto("/hiring/invitations");
  const sent = page.getByRole("article").filter({ hasText: "We'd love to have you on the team." });
  await expect(sent.getByText("Applied", { exact: true })).toBeVisible();
  await sent.getByRole("link", { name: "See their application" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Anna Novak");
});
