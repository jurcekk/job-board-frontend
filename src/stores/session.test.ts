import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { demoToken } from "@/lib/demo/http";
import { currentToken, readToken, SESSION_KEY, useSessionStore, useVisitor } from "@/stores/session";

const company = { id: 3, email: "hr@x.eu", passwordHash: "", role: "COMPANY" as const, emailVerified: true, deletedAt: null };

describe("session", () => {
  it("reads who is logged in from the token", () => {
    const now = new Date("2026-12-14T10:00:00Z");
    expect(readToken(demoToken(company, now))).toMatchObject({
      accountId: 3, role: "COMPANY", expiresAt: Date.parse("2026-12-14T11:00:00Z"),
    });
    expect(() => readToken("not-a-token")).toThrow();
  });

  it("remembers the login in localStorage, but never whether it has loaded", () => {
    useSessionStore.getState().logIn(demoToken(company, new Date()));
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY)!);
    expect(saved.state.session.accountId).toBe(3);
    expect(saved.state).not.toHaveProperty("ready");
  });

  it("gives out the token only while it is valid", () => {
    const session = useSessionStore.getState().logIn(demoToken(company, new Date()));
    expect(currentToken()).toBe(session.token);
    expect(currentToken(session.expiresAt + 1)).toBeNull();
    expect(useSessionStore.getState().expired).toBe(true);
  });

  it("only marks a session as expired when there was one", () => {
    useSessionStore.getState().expire();
    expect(useSessionStore.getState().expired).toBe(false);
  });

  it("tells pages who is looking", () => {
    useSessionStore.setState({ ready: false });
    const { result } = renderHook(() => useVisitor());
    expect(result.current.status).toBe("loading");

    act(() => useSessionStore.setState({ ready: true }));
    expect(result.current).toEqual({ status: "guest", role: null, accountId: null });

    act(() => void useSessionStore.getState().logIn(demoToken(company, new Date())));
    expect(result.current).toEqual({ status: "in", role: "COMPANY", accountId: 3 });

    act(() => useSessionStore.getState().logOut());
    expect(result.current.status).toBe("guest");
  });
});
