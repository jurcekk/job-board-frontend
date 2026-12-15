import type { z } from "zod";
import type { Role } from "@/lib/api/schemas";
import type { AccountRow, DemoDb } from "@/lib/demo/types";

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
  /** Whoever sent a valid token. */
  account: AccountRow | null;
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

const encode = (value: object) =>
  btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const TOKEN_LIFETIME_SECONDS = 3600;

/** Shaped like the backend's login token, but signed by nobody: it only opens the demo in this browser. */
export function demoToken(account: AccountRow, now: Date): string {
  const issuedAt = Math.floor(now.getTime() / 1000);
  const claims = { sub: String(account.id), role: account.role, iat: issuedAt, exp: issuedAt + TOKEN_LIFETIME_SECONDS };
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(claims)}.demo`;
}

export function accountFromToken(db: DemoDb, authorization: string | null, now: Date): AccountRow | null {
  if (!authorization) return null;
  const unauthorized = new DemoProblem(
    401,
    "Log in first, then send the token in the header 'Authorization: Bearer <token>'.",
  );
  try {
    const payload = authorization.replace(/^Bearer /, "").split(".")[1];
    const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    const account = db.accounts.find(({ id, deletedAt }) => id === Number(claims.sub) && !deletedAt);
    if (account && claims.exp * 1000 > now.getTime()) return account;
  } catch {
    // Not one of our tokens.
  }
  throw unauthorized;
}
