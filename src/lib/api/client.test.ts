import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { apiDownload, apiFetch, filenameFrom, queryString } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { useSessionStore } from "@/stores/session";
import { demoToken } from "@/lib/demo/http";

// These tests are about talking to the real backend, so demo mode is switched off for them.
vi.mock("@/lib/config", async (original) => ({ ...(await original<object>()), IS_DEMO: false }));

const fetchMock = vi.fn<typeof fetch>();

function logIn(expiresInSeconds = 3600) {
  const now = new Date(Date.now() - (3600 - expiresInSeconds) * 1000);
  const token = demoToken({ id: 7, email: "a@b.si", passwordHash: "", role: "USER", emailVerified: true, deletedAt: null }, now);
  useSessionStore.getState().logIn(token);
  return token;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("apiFetch", () => {
  it("sends the token, JSON and query, and checks the answer", async () => {
    const token = logIn();
    fetchMock.mockResolvedValue(Response.json({ id: 1, name: "Java" }));

    const result = await apiFetch("/things", {
      method: "POST", query: { q: "ja", skills: ["A", "B"], page: undefined }, body: { a: 1 },
      schema: z.object({ id: z.number(), name: z.string() }),
    });

    expect(result).toEqual({ id: 1, name: "Java" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/api/v1/things?q=ja&skills=A&skills=B");
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe(`Bearer ${token}`);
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

  it("drops an expired login before sending, so public pages still work", async () => {
    logIn(-10);
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await apiFetch("/jobs");
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has("Authorization")).toBe(false);
    expect(useSessionStore.getState()).toMatchObject({ session: null, expired: true });
  });

  it("ends the login when the backend refuses the token", async () => {
    logIn();
    fetchMock.mockResolvedValue(Response.json({ status: 401, detail: "Log in first, then send the token" }, { status: 401 }));
    await expect(apiFetch("/users/me")).rejects.toMatchObject({ status: 401, message: "Please log in to continue." });
    expect(useSessionStore.getState().expired).toBe(true);
  });

  it("keeps the login when a wrong password is the reason for 401", async () => {
    fetchMock.mockResolvedValue(Response.json({ status: 401, detail: "Wrong email or password." }, { status: 401 }));
    await expect(apiFetch("/auth/login", { method: "POST", body: {} })).rejects.toMatchObject({
      message: "Wrong email or password.",
    });
    expect(useSessionStore.getState().expired).toBe(false);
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
