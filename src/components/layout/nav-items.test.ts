import { describe, expect, it } from "vitest";
import { activeHref, GUEST_BAR, ROLE_LINKS } from "@/components/layout/nav-items";

describe("activeHref", () => {
  it("marks the exact page, and a page's own sub-pages", () => {
    expect(activeHref("/", GUEST_BAR)).toBe("/");
    expect(activeHref("/jobs", GUEST_BAR)).toBe("/jobs");
    expect(activeHref("/jobs/12", GUEST_BAR)).toBe("/jobs");
  });

  it("picks the closest match, so 'Home' isn't marked on every page", () => {
    expect(activeHref("/me/saved", ROLE_LINKS.USER)).toBe("/me/saved");
    expect(activeHref("/me", ROLE_LINKS.USER)).toBe("/me");
    expect(activeHref("/hiring/jobs/4/applicants", ROLE_LINKS.COMPANY)).toBe("/hiring/jobs");
  });

  it("marks nothing on pages outside the list, also not ones that only share the beginning", () => {
    expect(activeHref("/settings", ROLE_LINKS.USER)).toBeNull();
    // My profile isn't in the bar; Home must not light up for it.
    expect(activeHref("/me/profile", ROLE_LINKS.USER)).toBeNull();
    expect(activeHref("/hiring/profile", ROLE_LINKS.COMPANY)).toBeNull();
    expect(activeHref("/jobsearch", GUEST_BAR)).toBeNull();
  });

  it("keeps the phone bar to five places at most", () => {
    for (const items of [GUEST_BAR, ROLE_LINKS.USER, ROLE_LINKS.COMPANY]) expect(items.length).toBeLessThanOrEqual(5);
  });
});
