"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False on the server and during the first browser render, true after: for things only the browser knows. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
