"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useRouteHistory } from "@/stores/route-history";

/**
 * Remembers the previous page, so "Back" links can return to it with its search and scroll position.
 *
 * A newly opened page also starts at its top. Next.js keeps the scroll position when the new page is still in view,
 * and after a long list a shorter page often is: it would open at its bottom, with its title out of sight.
 * Back and Forward are left alone, so the browser returns to the earlier place; so are links to a #part of a page.
 */
export function RouteTracker() {
  const pathname = usePathname();
  const shown = useRef(pathname);
  const poppedTo = useRef<string | null>(null);

  useEffect(() => useRouteHistory.getState().visit(pathname), [pathname]);

  useEffect(() => {
    const remember = () => {
      poppedTo.current = window.location.pathname;
    };
    window.addEventListener("popstate", remember);
    return () => window.removeEventListener("popstate", remember);
  }, []);

  // Before the new page is painted, so its bottom never flashes.
  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    const fromHistory = poppedTo.current === pathname;
    poppedTo.current = null;
    if (!fromHistory && !window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
