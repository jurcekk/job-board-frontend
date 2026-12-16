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
  /** For pages whose address isn't known ahead: open `url`, then follow the link named `link`. */
  via?: { link: string | RegExp };
}

export const ROUTES: RouteCase[] = [
  { path: "/", url: "/", ready: "Just pinned up" },
  { path: "/jobs", url: "/jobs?workMode=HYBRID", ready: /^\d+ jobs$/ },
  // In the demo data, job 42 is an open job of company 1.
  { path: "/jobs/[id]", url: "/jobs/42", ready: "About the job" },
  { path: "/companies/[id]", url: "/companies/1", ready: /^Open jobs \(\d+\)$/ },
  { path: "/companies", url: "/companies", ready: /^\d+ companies$/ },
  { path: "/privacy", url: "/privacy", ready: "Cookies and storage in your browser" },
  { path: "/terms", url: "/terms", ready: "Reporting illegal content" },
  { path: "/imprint", url: "/imprint", ready: "Online dispute resolution" },
  { path: "/login", url: "/login", ready: "Forgot your password?" },
  { path: "/register", url: "/register", ready: "Which account do you need?" },
  { path: "/check-email", url: "/check-email?email=eva%40example.com", ready: "Check your email" },
  { path: "/verify-email", url: "/verify-email?token=old", ready: "This link doesn't work any more" },
  { path: "/forgot-password", url: "/forgot-password", ready: "Send me a link" },
  { path: "/reset-password", url: "/reset-password?token=x", ready: "Type it again" },
  { path: "/settings", url: "/settings", as: "seeker", ready: "anna@jobseeker.example" },
  // Anna was invited to job 42 and hasn't applied yet.
  { path: "/jobs/[id]/apply", url: "/jobs/42/apply", as: "seeker", ready: "Step 1 of 3" },
  { path: "/me", url: "/me", as: "seeker", ready: "Your profile is ready" },
  { path: "/me/profile", url: "/me/profile", as: "seeker", ready: "Companies can find my profile" },
  { path: "/me/applications", url: "/me/applications", as: "seeker", ready: "Data Engineer" },
  { path: "/me/saved", url: "/me/saved", as: "seeker", ready: "No longer taking applications" },
  { path: "/me/invitations", url: "/me/invitations", as: "seeker", ready: "Data Analyst" },
  { path: "/hiring", url: "/hiring", as: "company", ready: "Latest applications" },
  { path: "/hiring/profile", url: "/hiring/profile", as: "company", ready: "About the company" },
  { path: "/hiring/jobs", url: "/hiring/jobs", as: "company", ready: "Drafts are only visible to you" },
  { path: "/hiring/jobs/new", url: "/hiring/jobs/new", as: "company", ready: "Step 1 of 4" },
  { path: "/hiring/jobs/[id]/edit", url: "/hiring/jobs/42/edit", as: "company", ready: "Step 1 of 4" },
  { path: "/hiring/jobs/[id]/applicants", url: "/hiring/jobs/42/applicants", as: "company", ready: "Change the job" },
  // Application ids aren't known ahead, so the page is reached the way people do: from the list.
  { path: "/hiring/applications/[id]", url: "/hiring/jobs/42/applicants", via: { link: /^Jonas/ }, as: "company", ready: "Your answer" },
  { path: "/hiring/talent", url: "/hiring/talent", as: "company", ready: /^\d+ people$/ },
  { path: "/hiring/talent/[publicId]", url: "/hiring/talent", via: { link: "Backend developer" }, as: "company", ready: "Invite to apply" },
  { path: "/hiring/invitations", url: "/hiring/invitations", as: "company", ready: "Invitations you sent" },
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
