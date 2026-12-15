/**
 * Every page of the app, with an example address for pages that have a placeholder in their path. pages.spec.ts
 * checks each one, and fails when a page.tsx exists that isn't listed here, so no page escapes the checks.
 * `as` says who has to be logged in to see it.
 */
export interface RouteCase {
  path: string;
  url: string;
  as?: "seeker" | "company";
  /** Text that shows the page has finished loading. */
  ready: string | RegExp;
}

export const ROUTES: RouteCase[] = [
  { path: "/", url: "/", ready: "Just pinned up" },
];

/** Turns src/app/(group)/jobs/[id]/page.tsx into /jobs/[id]. */
export function routeOf(file: string): string {
  const parts = file
    .replace(/^src\/app/, "")
    .replace(/\/page\.tsx$/, "")
    .split("/")
    .filter((part) => part && !/^\(.*\)$/.test(part));
  return `/${parts.join("/")}`;
}
