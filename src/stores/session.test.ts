import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SESSION_KEY, useSessionStore, useVisitor } from "@/stores/session";

const company = { id: 3, email: "hr@x.eu", role: "COMPANY" as const, emailVerified: true };

describe("session", () => {
  it("remembers who is logged in, never a token, and never whether it has loaded", () => {
    useSessionStore.getState().logIn(company);
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY)!);
    expect(saved.state.session).toEqual({ accountId: 3, role: "COMPANY", email: "hr@x.eu" });
    expect(JSON.stringify(saved)).not.toMatch(/token/i);
    expect(saved.state).not.toHaveProperty("ready");
  });

  it("drops a session saved by an older version, which held the token itself", async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ state: { session: { token: "a.b.c", accountId: 3 } }, version: 0 }));
    await useSessionStore.persist.rehydrate();
    expect(useSessionStore.getState().session).toBeNull();
  });

  it("only marks a session as expired when there was one", () => {
    useSessionStore.getState().expire();
    expect(useSessionStore.getState().expired).toBe(false);
    useSessionStore.getState().logIn(company);
    useSessionStore.getState().expire();
    expect(useSessionStore.getState()).toMatchObject({ session: null, expired: true });
  });

  it("tells pages who is looking", () => {
    useSessionStore.setState({ ready: false });
    const { result } = renderHook(() => useVisitor());
    expect(result.current.status).toBe("loading");

    act(() => useSessionStore.setState({ ready: true }));
    expect(result.current).toEqual({ status: "guest", role: null, accountId: null });

    act(() => void useSessionStore.getState().logIn(company));
    expect(result.current).toEqual({ status: "in", role: "COMPANY", accountId: 3 });

    act(() => useSessionStore.getState().logOut());
    expect(result.current.status).toBe("guest");
  });
});
