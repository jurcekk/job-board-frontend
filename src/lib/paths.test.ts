import { describe, expect, it } from "vitest";
import { HOME_OF, loginHref, safeNext } from "@/lib/paths";

describe("paths", () => {
  it("only returns to addresses on this site", () => {
    expect(safeNext("/jobs/5/apply")).toBe("/jobs/5/apply");
    for (const unsafe of ["//evil.example", "/\\evil.example", "https://evil.example", "jobs", "", null, undefined]) {
      expect(safeNext(unsafe)).toBeNull();
    }
  });

  it("builds the login address and knows each account's home", () => {
    expect(loginHref()).toBe("/login");
    expect(loginHref("/jobs?q=a b")).toBe("/login?next=%2Fjobs%3Fq%3Da%20b");
    expect(HOME_OF).toEqual({ USER: "/me", COMPANY: "/hiring" });
  });
});
