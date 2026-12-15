import type { z } from "zod";
import { ApiError, NO_ANSWER } from "@/lib/api/errors";
import { API_BASE, IS_DEMO } from "@/lib/config";
import { currentToken, useSessionStore } from "@/stores/session";

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | QueryValue[]>;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  /** An object is sent as JSON, FormData as a file upload. */
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Every request to the API goes through here. It adds the login token, turns every failure into an
 * ApiError, and checks that the answer looks the way we expect.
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

/** Downloads a file that needs a login, which a plain link can't do: links don't send the token. */
export async function apiDownload(path: string): Promise<{ blob: Blob; filename: string }> {
  const response = await send(path, {});
  return {
    blob: await response.blob(),
    filename: filenameFrom(response.headers.get("Content-Disposition")) ?? "download",
  };
}

async function send(path: string, { method = "GET", query, body, signal }: RequestOptions): Promise<Response> {
  const headers = new Headers();
  const token = currentToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const isUpload = body instanceof FormData;
  if (body !== undefined && !isUpload) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await transport(`${API_BASE}${path}${queryString(query)}`, {
      method,
      headers,
      body: isUpload ? body : body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // the page no longer needs the answer
    throw new ApiError(NO_ANSWER);
  }

  if (response.ok) return response;
  // A refused token means the login is over: it ran out, or the account was deleted in another tab.
  if (response.status === 401 && token) useSessionStore.getState().expire();
  throw await ApiError.from(response);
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
