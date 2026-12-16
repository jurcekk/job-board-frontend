import { DemoProblem, LOGIN_FIRST, matchPath, sessionFromCookie, type Context } from "@/lib/demo/http";
import { ROUTES } from "@/lib/demo/routes";
import { loadCookies, loadDemo, resetDemo, saveCookies, saveDemo } from "@/lib/demo/store";
import type { DemoEmail } from "@/lib/demo/types";

/** Long enough to see the loading states, short enough not to annoy. */
const DELAY_MS = process.env.NODE_ENV === "test" ? 0 : 350;

const TITLES: Record<number, string> = {
  400: "Invalid request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict",
  413: "Content Too Large", 415: "Unsupported Media Type", 429: "Too Many Requests",
};

/**
 * Stands in for `fetch` in demo mode: same addresses, same answers as the Spring Boot backend, but the data
 * lives in this browser. Nothing leaves the device.
 */
export async function demoFetch(url: string, init: RequestInit = {}): Promise<Response> {
  if (DELAY_MS) await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  init.signal?.throwIfAborted();
  try {
    return await answer(new URL(url, "http://localhost"), init);
  } catch (error) {
    if (!(error instanceof DemoProblem)) throw error;
    const { status, detail, errors } = error;
    return Response.json({ title: TITLES[status], status, detail, ...(errors && { errors }) }, { status });
  }
}

async function answer(url: URL, init: RequestInit): Promise<Response> {
  const now = new Date();
  const db = loadDemo();
  const cookies = loadCookies();
  const path = url.pathname.replace(/^\/api\/v1/, "");
  let session;
  try {
    session = sessionFromCookie(db, cookies, path, now);
  } catch (refused) {
    // A real cookie runs out with its token, and the web app then renews the login: drop this one likewise.
    saveCookies({ ...cookies, access: null });
    throw refused;
  }
  const account = session ? (db.accounts.find((row) => row.id === session.accountId) ?? null) : null;

  for (const [method, pattern, access, handler] of ROUTES) {
    const params = method === (init.method ?? "GET") ? matchPath(pattern, path) : null;
    if (!params) continue;
    if (access !== "public" && !account) {
      throw new DemoProblem(401, LOGIN_FIRST);
    }
    if ((access === "USER" || access === "COMPANY") && account?.role !== access) {
      throw new DemoProblem(403, "Your account can't use this endpoint.");
    }
    const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
    const context: Context = { db, now, params, query: url.searchParams, body, account, session, cookies };
    let result;
    try {
      result = await handler(context);
    } finally {
      saveCookies(cookies); // like Set-Cookie, which also comes with error answers
    }
    saveDemo(db);
    if (result instanceof Response) return result;
    return result === undefined ? new Response(null, { status: 204 }) : Response.json(result);
  }
  throw new DemoProblem(404, `No endpoint ${init.method ?? "GET"} ${path}.`);
}

/** The newest unopened email for an address, so the demo can show the link that would be in the inbox. */
export function demoInbox(to: string, kind?: DemoEmail["kind"]): DemoEmail | null {
  return (
    loadDemo().emails.findLast(
      (email) => email.to === to.trim().toLowerCase() && !email.used && (!kind || email.kind === kind),
    ) ?? null
  );
}

export { resetDemo };
