"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeHref, GUEST_BAR, ROLE_LINKS } from "@/components/layout/nav-items";
import { useVisitor } from "@/stores/session";

/** Phones and tablets: the main places, within reach of the thumb and always with their names. */
export function BottomNav() {
  const { status, role } = useVisitor();
  const pathname = usePathname();
  const items = role ? ROLE_LINKS[role] : GUEST_BAR;
  const active = activeHref(pathname, items);

  return (
    <>
      {/* Keeps the end of the page from hiding behind the bar. */}
      <div aria-hidden="true" className="h-[calc(4.25rem+env(safe-area-inset-bottom))] shrink-0 lg:hidden" />
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {status !== "loading" && (
          <ul className="mx-auto flex h-17 max-w-xl">
            {items.map(({ href, short, icon: Icon }) => (
              <li key={href} className="min-w-0 flex-1">
                <Link
                  href={href}
                  aria-current={active === href ? "page" : undefined}
                  className="relative flex h-full flex-col items-center justify-center gap-1 text-[0.8rem] leading-none font-medium text-muted-foreground aria-[current=page]:font-bold aria-[current=page]:text-primary"
                >
                  {active === href && (
                    <motion.span
                      layoutId="bottom-nav-marker"
                      className="absolute inset-x-3 top-0 h-1 rounded-b-full bg-primary"
                    />
                  )}
                  <Icon className="size-6" aria-hidden="true" />
                  {short}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </>
  );
}
