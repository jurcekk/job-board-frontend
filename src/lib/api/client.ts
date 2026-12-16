import type { z } from "zod";
import { ApiError, NO_ANSWER } from "@/lib/api/errors";
import { apiBase, IS_DEMO } from "@/lib/config";
import { useSessionStore } from "@/stores/session";

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | QueryValue[]>;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  /** An object is sent as JSON, FormData as a file upload. */
  body?: unknown;
  signal?: AbortSignal;
  /** Finish the request even if the page closes meanwhile (no file uploads). */
  keepalive?: boolean;
}

/**
 * Every request to the API goes through here. The login travels in httpOnly cookies that the browser sends by
 * itself; this code never sees it. It adds the CSRF header, renews the login when it has run out, turns every
 * failure into an ApiError, and checks that the answer looks the way we expect.
 */
export async function apiFetch<T extends z.ZodType>(
  path: string,
  options: RequestOptions & { schema: T },
): Promise<z.output<T>>;
export async function apiFetch(path: string, options?: RequestOptions): Promise<void>;
export async function apiFetch(path: string, options: RequestOptions & { schema?: z.ZodType } = {}) {
  const response = await send(path, options);
  if (!options.schema) return undefined;

  const parsed = options.schema.safeParse(await response.json());
  if (!parsed.success) {
    console.error(`Unexpected answer from ${path}`, parsed.error);
    throw new ApiError(response.status);
  }
  return parsed.data;
}

/** Downloads a file that needs a login and saves it with its own name, which a plain link can't do. */
export async function apiDownload(path: string): Promise<{ blob: Blob; filename: string }> {
  const response = await send(path, {});
  return {
    blob: await response.blob(),
    filename: filenameFrom(response.headers.get("Content-Disposition")) ?? "download",
  };
}

/** The endpoints that log in and out themselves: their 401 means "wrong password" or "no login", not "renew". */
const AUTH_PATH = /^\/auth\//;

async function send(path: string, options: RequestOptions): Promise<Response> {
  let response = await attempt(path, options);
  if (response.ok) return response;

  if (response.status === 401 && !AUTH_PATH.test(path) && inBrowser()) {
    // The short access token ran out (or its login ended). Renew it once and try again. If the login can't be
    // renewed, the refusal deleted the cookies, so the second try goes out as a guest: public pages still work.
    if (!(await renewLogin())) useSessionStore.getState().expire();
    response = await attempt(path, options);
    if (response.status === 401) useSessionStore.getState().expire();
  } else if (response.status === 403 && (await isCsrfRefusal(response))) {
    // The CSRF cookie was missing or old; the refusal brought a new one.
    response = await attempt(path, options);
  }

  if (response.ok) return response;
  throw await ApiError.from(response);
}

async function attempt(path: string, { method = "GET", query, body, signal, keepalive }: RequestOptions): Promise<Response> {
  const headers = new Headers();
  const isUpload = body instanceof FormData;
  if (body !== undefined && !isUpload) headers.set("Content-Type", "application/json");
  if (method !== "GET") setCsrfHeader(headers);
  try {
    return await transport(`${apiBase()}${path}${queryString(query)}`, {
      method,
      headers,
      body: isUpload ? body : body === undefined ? undefined : JSON.stringify(body),
      signal,
      keepalive,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // the page no longer needs the answer
    throw new ApiError(NO_ANSWER);
  }
}

let renewal: Promise<boolean> | null = null;

/**
 * Swaps the refresh cookie for new login cookies. Requests that fail together share one renewal, and open tabs
 * take turns (a Web Lock): each refresh token works once, and using one twice would end the login everywhere.
 */
export function renewLogin(): Promise<boolean> {
  renewal ??= (async () => {
    const refresh = async () => {
      const headers = new Headers();
      setCsrfHeader(headers);
      try {
        const response = await transport(`${apiBase()}/auth/refresh`, { method: "POST", headers });
        return response.ok;
      } catch {
        return false;
      }
    };
    const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
    return locks ? locks.request("jobboard-login-renewal", refresh) : refresh();
  })().finally(() => {
    renewal = null;
  });
  return renewal;
}

function inBrowser(): boolean {
  return typeof window !== "undefined";
}

/** The backend's CSRF cookie, copied into the header it checks. Another website can't read the cookie to do this. */
function setCsrfHeader(headers: Headers) {
  if (typeof document === "undefined") return;
  const token = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)?.[1];
  if (token) headers.set("X-XSRF-TOKEN", decodeURIComponent(token));
}

async function isCsrfRefusal(response: Response): Promise<boolean> {
  try {
    const problem: unknown = await response.clone().json();
    return typeof problem === "object" && problem !== null && "code" in problem && problem.code === "CSRF";
  } catch {
    return false;
  }
}

async function transport(url: string, init: RequestInit): Promise<Response> {
  if (IS_DEMO) {
    const { demoFetch } = await import("@/lib/demo/server"); // only downloaded in demo mode
    return demoFetch(url, init);
  }
  return fetch(url, init);
}

/** {q: "java", skills: ["Java", "SQL"], page: undefined} → "?q=java&skills=Java&skills=SQL" */
export function queryString(query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== null && item !== "") params.append(name, String(item));
    }
  }
  const text = params.toString();
  return text && `?${text}`;
}

/** attachment; filename="=?UTF-8?Q?cv.pdf?="; filename*=UTF-8''cv.pdf → cv.pdf */
export function filenameFrom(disposition: string | null): string | null {
  const encoded = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) return decodeURIComponent(encoded);
  return disposition?.match(/filename="([^"]+)"/i)?.[1] ?? null;
}
