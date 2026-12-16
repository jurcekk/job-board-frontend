import type { z } from "zod";
import type { Role } from "@/lib/api/schemas";
import type { AccountRow, DemoCookies, DemoDb, DemoSession } from "@/lib/demo/types";

/** Thrown by a handler to answer with an error, like the backend's ApiException. */
export class DemoProblem extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
    readonly errors?: { field: string; message: string }[],
  ) {
    super(detail);
  }
}

export interface Context {
  db: DemoDb;
  now: Date;
  /** The {parts} of the path, e.g. {id: "12"}. */
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
  /** Whoever sent a valid login cookie, and that login. */
  account: AccountRow | null;
  session: DemoSession | null;
  /** The browser's cookies; handlers change them like Set-Cookie does. */
  cookies: DemoCookies;
}

/** Who may call an endpoint, as in the backend's SecurityConfig. */
export type Access = "public" | "login" | Role;
export type Handler = (context: Context) => unknown;
export type Route = [method: string, path: string, access: Access, handler: Handler];

/** Checks a body against its rules and answers 400 with every invalid field, like the backend. */
export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.output<T> {
  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;
  throw new DemoProblem(
    400,
    "One or more fields are invalid.",
    result.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
  );
}

/** "/jobs/{id}" against "/jobs/12" → {id: "12"}, or null when they don't match. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const wanted = pattern.split("/");
  const actual = path.split("/");
  if (wanted.length !== actual.length) return null;
  const params: Record<string, string> = {};
  for (const [index, part] of wanted.entries()) {
    if (part.startsWith("{")) params[part.slice(1, -1)] = decodeURIComponent(actual[index]);
    else if (part !== actual[index]) return null;
  }
  return params;
}

export const ACCESS_LIFETIME_SECONDS = 15 * 60;

const randomToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, "0")).join("");

/** A new login with fresh cookies, like LoginSessionService.start. */
export function startSession(db: DemoDb, account: AccountRow, now: Date, cookies: DemoCookies): DemoSession {
  const session: DemoSession = {
    id: db.nextId++, accountId: account.id, access: "", accessExpiresAt: "", refresh: "", previousRefresh: null,
    endedAt: null,
  };
  db.sessions.push(session);
  renewSession(session, now, cookies);
  return session;
}

/** New tokens for a login; the old refresh token is remembered, to notice if it is used again. */
export function renewSession(session: DemoSession, now: Date, cookies: DemoCookies): void {
  session.previousRefresh = session.refresh || null;
  session.access = randomToken();
  session.accessExpiresAt = new Date(now.getTime() + ACCESS_LIFETIME_SECONDS * 1000).toISOString();
  session.refresh = randomToken();
  Object.assign(cookies, { access: session.access, refresh: session.refresh });
}

export const LOGIN_FIRST = "Log in first. (API tools: send the token in the header 'Authorization: Bearer <token>'.)";

/**
 * The login the access cookie belongs to. Like the backend, a cookie that no longer works is refused with 401,
 * even on public pages; under /auth it's ignored, so refreshing and logging out still work.
 */
export function sessionFromCookie(db: DemoDb, cookies: DemoCookies, path: string, now: Date): DemoSession | null {
  if (!cookies.access || path.startsWith("/auth/")) return null;
  const session = db.sessions.find((row) => row.access === cookies.access);
  const account = db.accounts.find((row) => row.id === session?.accountId && !row.deletedAt);
  if (session && account && !session.endedAt && Date.parse(session.accessExpiresAt) > now.getTime()) return session;
  throw new DemoProblem(401, LOGIN_FIRST);
}
