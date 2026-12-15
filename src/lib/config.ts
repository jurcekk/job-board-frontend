/** Read once, at build time: Next.js replaces NEXT_PUBLIC_* with their values in the browser code. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");
export const API_BASE = `${API_URL}/api/v1`;

/** Demo mode: the app talks to an in-memory copy of the API with sample data, no backend needed. */
export const IS_DEMO = process.env.NEXT_PUBLIC_API_MODE === "demo";

/** Company logos arrive as "/api/v1/companies/6/logo", relative to the backend. */
export function assetUrl(path: string | null): string | null {
  return path?.startsWith("/") ? `${API_URL}${path}` : path;
}
