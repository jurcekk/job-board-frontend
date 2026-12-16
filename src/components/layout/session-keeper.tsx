"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { api } from "@/lib/api/endpoints";
import { SESSION_KEY, useSessionStore } from "@/stores/session";

/**
 * Reads the saved session, checks once that its login still works, and keeps open tabs and loaded data in step
 * with it. Renewing the login while pages are used happens in apiFetch.
 */
export function SessionKeeper() {
  const queryClient = useQueryClient();

  useEffect(() => {
    void useSessionStore.persist.rehydrate();
    // Logging in or out in one tab does the same in the others.
    const onStorage = (event: StorageEvent) => {
      if (event.key === SESSION_KEY) void useSessionStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const accountId = useSessionStore((state) => (state.ready ? state.session?.accountId : undefined));
  useEffect(() => {
    if (accountId === undefined) return;
    // The login may have ended while the site was closed: after 30 days away, or a password change elsewhere.
    // A 401 here (after trying to renew) ends the session in apiFetch.
    api.account().then(
      (account) => {
        const { session, logIn } = useSessionStore.getState();
        if (session && (session.accountId !== account.id || session.role !== account.role)) logIn(account);
      },
      () => {}, // offline, or already handled
    );
  }, [accountId]);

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
