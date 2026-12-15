"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { SESSION_KEY, useSessionStore } from "@/stores/session";

/** setTimeout can't wait longer than this; a login lasts an hour, so it only matters for odd clocks. */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/** Reads the saved login, ends it on time, and keeps open tabs and loaded data in step with it. */
export function SessionKeeper() {
  const queryClient = useQueryClient();
  const expiresAt = useSessionStore((state) => state.session?.expiresAt);

  useEffect(() => {
    void useSessionStore.persist.rehydrate();
    // Logging in or out in one tab does the same in the others.
    const onStorage = (event: StorageEvent) => {
      if (event.key === SESSION_KEY) void useSessionStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!expiresAt) return;
    const wait = Math.min(Math.max(expiresAt - Date.now(), 0), MAX_TIMEOUT_MS);
    const timer = setTimeout(() => useSessionStore.getState().expire(), wait);
    return () => clearTimeout(timer);
  }, [expiresAt]);

  useEffect(
    () =>
      useSessionStore.subscribe((state, previous) => {
        if (state.session?.accountId === previous.session?.accountId) return;
        // Someone else is looking now: forget the last person's data and reload what's on the page.
        queryClient.removeQueries({ queryKey: ["me"] });
        void queryClient.invalidateQueries();
      }),
    [queryClient],
  );

  return null;
}
