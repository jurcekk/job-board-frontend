/**
 * Where the browser finds the API: under this site's own address. The server forwards /api to the backend
 * (next.config.ts in development, the reverse proxy in production), so the login cookies belong to this site
 * and the browser sends them along without any cross-site rules.
 */
export const API_PATH = "/api/v1";

/**
 * Where the server reaches the backend directly: for pages rendered on the server, the sitemap, and the
 * forwarding above. Read when it's used, so one build works with any backend address.
 */
export function backendUrl(): string {
  return (process.env.BACKEND_URL || "http://localhost:8080").replace(/\/$/, "");
}

/** The API's base for this code: relative in the browser, the backend itself on the server and in Node tests. */
export function apiBase(): string {
  return typeof window === "undefined" ? `${backendUrl()}${API_PATH}` : API_PATH;
}

/** Demo mode: the app talks to an in-memory copy of the API with sample data, no backend needed. */
export const IS_DEMO = process.env.NEXT_PUBLIC_API_MODE === "demo";

/** The public address of the site, for links that leave it: search engines, shared links, the sitemap. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5173").replace(/\/$/, "");

/** Company logos arrive as "/api/v1/companies/6/logo", which works as it is on this site. */
export function assetUrl(path: string | null): string | null {
  return path;
}

/** The same, for places outside this site that need a full address (search engines' structured data). */
export function absoluteUrl(path: string): string {
  return path.startsWith("/") ? `${SITE_URL}${path}` : path;
}
