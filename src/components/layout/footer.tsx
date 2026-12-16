"use client";

import Link from "next/link";
import { SITE_NAME } from "@/lib/seo";
import { useVisitor } from "@/stores/session";

const GUEST_LINKS = [
  { href: "/jobs", label: "Find jobs" },
  { href: "/companies", label: "Companies" },
  { href: "/register", label: "Sign up" },
  { href: "/register?type=company", label: "Post a job" },
  { href: "/login", label: "Log in" },
];

const MEMBER_LINKS = [
  { href: "/jobs", label: "Find jobs" },
  { href: "/companies", label: "Companies" },
  { href: "/settings", label: "Settings" },
];

/** The same for everyone, so they can always be found (the law asks for that of the imprint, in some countries). */
const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/imprint", label: "Imprint" },
];

export function Footer() {
  const { status } = useVisitor();
  const links = status === "in" ? MEMBER_LINKS : GUEST_LINKS;
  return (
    <footer className="mt-16 border-t bg-muted">
      <div className="page-x flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">Jobs in the 27 countries of the European Union.</p>
        <nav aria-label="Footer" className={status === "loading" ? "invisible" : undefined}>
          <ul className="flex flex-wrap gap-x-6">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="flex min-h-11 items-center font-medium underline-offset-4 hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="page-x flex flex-col gap-2 border-t border-border/60 py-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>© {SITE_NAME}</p>
        <nav aria-label="Legal">
          <ul className="flex flex-wrap gap-x-6">
            {LEGAL_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="flex min-h-11 items-center underline-offset-4 hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
