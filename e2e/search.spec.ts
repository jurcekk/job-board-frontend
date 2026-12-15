import { expect, test } from "@playwright/test";

test.describe("job search", () => {
  test("filters, shows chips, pages and opens a job", async ({ page }, testInfo) => {
    await page.goto("/jobs");
    const count = page.getByRole("heading", { name: /^\d+ jobs$/ });
    await expect(count).toBeVisible();
    const all = Number((await count.textContent())!.split(" ")[0]);

    if (testInfo.project.name === "desktop") {
      await page.getByRole("complementary", { name: "Filters" }).getByLabel("Where you work").selectOption({ label: "Work from home" });
    } else {
      await page.getByRole("button", { name: /^Filters/ }).click();
      const panel = page.getByRole("dialog", { name: "Filters" });
      await panel.getByLabel("Where you work").selectOption({ label: "Work from home" });
      const show = panel.getByRole("button", { name: /^Show \d+ jobs?$/ });
      await expect(show).not.toHaveText(`Show ${all} jobs`);
      await show.click();
      await expect(panel).toBeHidden();
    }
    await expect(page).toHaveURL(/workMode=REMOTE/);
    await expect(page.getByRole("list", { name: "Filters that are on" })).toContainText("Work from home");
    await expect(count).not.toHaveText(`${all} jobs`);
    const remote = Number((await count.textContent())!.split(" ")[0]);
    expect(remote).toBeLessThan(all);

    // Every card on the page says it's from home.
    const cards = page.getByRole("article");
    await expect(cards.first()).toBeVisible();
    await expect(cards.filter({ hasNotText: "Work from home" })).toHaveCount(0);

    await page.getByRole("button", { name: /^Work from home\s*: remove this filter$/ }).click();
    await expect(count).toHaveText(`${all} jobs`);

    await page.getByRole("link", { name: "Next page" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(/^Page 2 of \d+$/)).toBeVisible();

    const title = await cards.first().getByRole("heading").textContent();
    await cards.first().getByRole("link").first().click();
    await expect(page.getByRole("heading", { level: 1, name: title! })).toBeVisible();
    await page.getByRole("link", { name: "Back to the jobs" }).click();
    await expect(page).toHaveURL(/page=2/);
  });

  test("a job far down the list opens without a jump, and Back returns to the same place", async ({ page }) => {
    await page.goto("/jobs");
    const cards = page.getByRole("main").getByRole("article");
    await expect(cards).toHaveCount(20);
    const card = cards.nth(17);
    const title = (await card.getByRole("heading").textContent())!;
    await card.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    expect(before).toBeGreaterThan(1000);

    const heading = page.getByRole("heading", { level: 1, name: title });
    async function expectSamePlace() {
      await expect(page).toHaveURL(/\/jobs$/);
      await expect(card).toBeInViewport();
      expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(50);
    }

    await card.getByRole("link", { name: title, exact: true }).click();
    await expect(heading).toBeVisible();
    // The job's page starts at its top.
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    // The page's own Back link…
    await page.getByRole("link", { name: "Back to the jobs" }).click();
    await expectSamePlace();
    // …and the browser's Back button.
    await card.getByRole("link", { name: title, exact: true }).click();
    await expect(heading).toBeVisible();
    await page.goBack();
    await expectSamePlace();
  });

  test("searches from the search box and offers the search again later", async ({ page }) => {
    await page.goto("/jobs");
    await page.getByLabel("What work?").fill("nurse");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/q=nurse/);
    await expect(page.getByRole("article").first()).toContainText(/Nurse/i);
    await page.goto("/jobs");
    await expect(page.getByRole("link", { name: "nurse", exact: true })).toBeVisible();
  });

  test("a guest who wants to apply logs in and comes back", async ({ page }) => {
    await page.goto("/jobs/42");
    await page.getByRole("link", { name: "Log in to apply" }).click();
    await expect(page.getByText("Please log in to continue.")).toBeVisible();
    await page.getByLabel("Email").fill("marko@jobseeker.example");
    await page.getByLabel("Password", { exact: true }).fill("dev-password");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/jobs\/42\/apply$/);
  });

  test("a job seeker saves and un-saves a job, and it stays that way", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "As a job seeker" }).click();
    await expect(page).toHaveURL(/\/me$/);
    // Anna saved job 42 in the sample data.
    await page.goto("/jobs/42");
    const button = page.getByRole("main").getByRole("button", { name: /^Save/ });
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await button.click();
    await expect(page.getByText("Removed from your saved jobs.")).toBeVisible();
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await button.click();
    await expect(page.getByText("Saved. You'll find it under Saved jobs.")).toBeVisible();
    await page.reload();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  });
});
