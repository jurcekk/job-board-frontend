import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { apiDownload, apiFetch, filenameFrom, queryString } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { useSessionStore } from "@/stores/session";

// These tests are about talking to the real backend, so demo mode is switched off for them.
vi.mock("@/lib/config", async (original) => ({ ...(await original<object>()), IS_DEMO: false }));

const fetchMock = vi.fn<typeof fetch>();

function logIn() {
  useSessionStore.getState().logIn({ id: 7, email: "a@b.si", role: "USER", emailVerified: true });
}

const problem = (status: number, detail: string, extra: object = {}) =>
  Response.json({ status, detail, ...extra }, { status });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = "XSRF-TOKEN=; max-age=0";
});

describe("apiFetch", () => {
  it("sends JSON, the query and the CSRF header to this site's /api, and checks the answer", async () => {
    document.cookie = "XSRF-TOKEN=abc%3D";
    fetchMock.mockResolvedValue(Response.json({ id: 1, name: "Java" }));

    const result = await apiFetch("/things", {
      method: "POST", query: { q: "ja", skills: ["A", "B"], page: undefined }, body: { a: 1 },
      schema: z.object({ id: z.number(), name: z.string() }),
    });

    expect(result).toEqual({ id: 1, name: "Java" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/things?q=ja&skills=A&skills=B");
    const headers = new Headers(init?.headers);
    expect(headers.has("Authorization")).toBe(false); // the login is in httpOnly cookies the browser adds
    expect(headers.get("X-XSRF-TOKEN")).toBe("abc=");
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(init?.body).toBe('{"a":1}');
  });

  it("sends uploads as they are, without a JSON header", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const form = new FormData();
    await apiFetch("/upload", { method: "PUT", body: form });
    const init = fetchMock.mock.calls[0][1];
    expect(init?.body).toBe(form);
    expect(new Headers(init?.headers).has("Content-Type")).toBe(false);
  });

  it("renews a login that ran out, then sends the request again", async () => {
    logIn();
    fetchMock
      .mockResolvedValueOnce(problem(401, "Log in first. (API tools: send the token ...)"))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json({ id: 1 }));

    await expect(apiFetch("/users/me", { schema: z.object({ id: z.number() }) })).resolves.toEqual({ id: 1 });
    expect(fetchMock.mock.calls.map(([url, init]) => `${init?.method} ${url}`)).toEqual([
      "GET /api/v1/users/me", "POST /api/v1/auth/refresh", "GET /api/v1/users/me",
    ]);
    expect(useSessionStore.getState().session).not.toBeNull();
  });

  it("shares one renewal between requests that fail together", async () => {
    logIn();
    fetchMock.mockImplementation(async (url) =>
      String(url).endsWith("/auth/refresh") ? new Response(null, { status: 204 }) : problem(401, "Log in first."),
    );
    await Promise.allSettled([apiFetch("/a"), apiFetch("/b"), apiFetch("/c")]);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/auth/refresh"))).toHaveLength(1);
  });

  it("ends the session when the login can't be renewed, and still loads public pages", async () => {
    logIn();
    fetchMock
      .mockResolvedValueOnce(problem(401, "Log in first."))
      .mockResolvedValueOnce(problem(401, "Your login has ended. Log in again."))
      .mockResolvedValueOnce(Response.json([])); // the cookies are gone: as a guest, the jobs load
    await expect(apiFetch("/jobs", { schema: z.array(z.number()) })).resolves.toEqual([]);
    expect(useSessionStore.getState()).toMatchObject({ session: null, expired: true });
  });

  it("says to log in when a page needs a login that can't be renewed", async () => {
    logIn();
    fetchMock.mockResolvedValue(problem(401, "Log in first. (API tools: send the token in the header ...)"));
    await expect(apiFetch("/users/me")).rejects.toMatchObject({ status: 401, message: "Please log in to continue." });
    expect(useSessionStore.getState().expired).toBe(true);
  });

  it("sends a change again once when the CSRF cookie was out of date", async () => {
    fetchMock
      .mockResolvedValueOnce(problem(403, "This request failed a security check.", { code: "CSRF" }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    await apiFetch("/users/me/skills", { method: "PUT", body: { skills: [] } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("doesn't repeat a request refused for its role", async () => {
    fetchMock.mockResolvedValue(problem(403, "Your account can't use this endpoint."));
    await expect(apiFetch("/talent")).rejects.toMatchObject({ status: 403 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the login when a wrong password is the reason for 401", async () => {
    fetchMock.mockResolvedValue(Response.json({ status: 401, detail: "Wrong email or password." }, { status: 401 }));
    await expect(apiFetch("/auth/login", { method: "POST", body: {} })).rejects.toMatchObject({
      message: "Wrong email or password.",
    });
    expect(useSessionStore.getState().expired).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1); // no attempt to renew
  });

  it("turns a lost connection into a readable error", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(apiFetch("/jobs")).rejects.toMatchObject({ status: 0 });
  });

  it("lets an abort through as it is", async () => {
    const controller = new AbortController();
    controller.abort();
    fetchMock.mockRejectedValue(new DOMException("aborted", "AbortError"));
    await expect(apiFetch("/jobs", { signal: controller.signal })).rejects.toBeInstanceOf(DOMException);
  });

  it("refuses an answer of the wrong shape instead of showing nonsense", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(Response.json({ id: "one" }));
    await expect(apiFetch("/things", { schema: z.object({ id: z.number() }) })).rejects.toBeInstanceOf(ApiError);
  });
});

describe("downloads", () => {
  it("returns the file and its name", async () => {
    fetchMock.mockResolvedValue(
      new Response("%PDF-", { headers: { "Content-Disposition": "attachment; filename*=UTF-8''Anna%20CV.pdf" } }),
    );
    const { blob, filename } = await apiDownload("/users/me/cv");
    expect(filename).toBe("Anna CV.pdf");
    expect(await blob.text()).toBe("%PDF-");
  });

  it("reads every common form of the filename header", () => {
    expect(filenameFrom('attachment; filename="cv.pdf"')).toBe("cv.pdf");
    expect(filenameFrom("attachment; filename=\"=?UTF-8?Q?x?=\"; filename*=UTF-8''%C4%8Drt.pdf")).toBe("črt.pdf");
    expect(filenameFrom(null)).toBeNull();
  });
});

describe("queryString", () => {
  it("leaves out empty values and repeats lists", () => {
    expect(queryString({ q: "", country: "DE", skills: ["Java", "SQL"], page: 0, none: null })).toBe(
      "?country=DE&skills=Java&skills=SQL&page=0",
    );
    expect(queryString({})).toBe("");
  });
});
