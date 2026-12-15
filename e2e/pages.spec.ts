import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible, logIn, sidewaysScroll, tooWide } from "./helpers";
import { ROUTES, routeOf, type RouteCase } from "./routes";

function pageFiles(dir = "src/app"): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pageFiles(path);
    return entry.name === "page.tsx" ? [relative(".", path)] : [];
  });
}

test("every page is in the route table", () => {
  const listed = new Set(ROUTES.map(({ path }) => path));
  const missing = pageFiles().map(routeOf).filter((route) => !listed.has(route));
  expect(missing, "Add these pages to e2e/routes.ts").toEqual([]);
});

const WIDTHS = [320, 390, 768, 1280];

async function open(page: Page, route: { url: string; via?: RouteCase["via"] }) {
  await page.goto(route.url);
  if (route.via) await page.getByRole("link", { name: route.via.link }).first().click();
}

for (const route of [...ROUTES, { path: "404", url: "/no-such-page", ready: "This page isn't here" }]) {
  test.describe(`${route.path}`, () => {
    test.beforeEach(async ({ page }) => {
      if ("as" in route && route.as) await logIn(page, route.as);
    });

    for (const colorScheme of ["light", "dark"] as const) {
      test(`is accessible in ${colorScheme} colors`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await open(page, route);
        await expect(page.getByText(route.ready).first()).toBeVisible();
        // A fade that's still running would be measured half-transparent.
        await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
        await expectAccessible(page);
      });
    }

    test("never scrolls sideways", async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "one project is enough: it resizes through all widths");
      await open(page, route);
      await expect(page.getByText(route.ready).first()).toBeVisible();
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await page.waitForTimeout(150);
        expect(await sidewaysScroll(page), `at ${width}px: ${(await tooWide(page)).join(", ")}`).toBe(0);
      }
    });
  });
}
