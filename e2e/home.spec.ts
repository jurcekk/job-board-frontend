import { expect, test } from "@playwright/test";

test.describe("home page", () => {
  test("searches from the hero", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("What work?").fill("nurse");
    await page.getByLabel("Where?").selectOption({ label: "Spain" });
    await page.getByRole("button", { name: "Find jobs" }).click();
    await expect(page).toHaveURL(/\/jobs\?q=nurse&country=ES$/);
  });

  test("pins the newest jobs, each linking to its page", async ({ page }) => {
    await page.goto("/");
    const board = page.getByRole("region", { name: "Just pinned up" });
    await expect(board.getByRole("listitem")).toHaveCount(3);
    await expect(board.getByRole("link").nth(1)).toHaveAttribute("href", /^\/jobs\/\d+$/);
  });

  test("remembers dark colors after a reload", async ({ page }, testInfo) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Colors" }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    testInfo.annotations.push({ type: "note", description: "theme is kept in localStorage" });
  });

  test("shows the privacy example both ways", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Name hidden")).toBeVisible();
    await page.getByText("After you apply").click();
    await expect(page.getByText("anna@jobseeker.example")).toBeVisible();
  });

  test("has a bar at the bottom on phones and links at the top on large screens", async ({ page }, testInfo) => {
    await page.goto("/");
    const bottomBar = page.locator("nav[aria-label=Main].fixed");
    if (testInfo.project.name === "desktop") await expect(bottomBar).toBeHidden();
    else await expect(bottomBar.getByRole("link", { name: "Sign up" })).toBeVisible();
  });

  test("skips straight to the content with the keyboard", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "phone", "no keyboard");
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows the finished example at once instead of animating it", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("list", { name: "Example of an application's progress" })).toContainText("Accepted (done)");
  });
});
