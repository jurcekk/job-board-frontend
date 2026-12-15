"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useRouteHistory } from "@/stores/route-history";

/** Remembers the previous page, so "Back" links can return to it with its search and scroll position. */
export function RouteTracker() {
  const pathname = usePathname();
  useEffect(() => useRouteHistory.getState().visit(pathname), [pathname]);
  return null;
}
