"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMenu } from "@/components/layout/account-menu";
import { Logo } from "@/components/layout/logo";
import { activeHref, GUEST_LINKS, ROLE_LINKS } from "@/components/layout/nav-items";
import { ThemeMenu } from "@/components/layout/theme-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useVisitor } from "@/stores/session";

export function Header() {
  const { status, role } = useVisitor();
  const pathname = usePathname();
  const links = role ? ROLE_LINKS[role] : GUEST_LINKS;
  const active = activeHref(pathname, links);

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="page-x flex h-18 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className={cn("hidden items-center gap-1 lg:flex", status === "loading" && "invisible")}>
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={active === href ? "page" : undefined}
              className="flex min-h-11 items-center rounded-xl px-3.5 font-medium transition-colors hover:bg-accent aria-[current=page]:bg-secondary aria-[current=page]:font-semibold aria-[current=page]:text-secondary-foreground"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className={cn("flex items-center gap-2", status === "loading" && "invisible")}>
          {role ? (
            <AccountMenu role={role} />
          ) : (
            <>
              <ThemeMenu />
              <Button variant="outline" asChild className="hidden lg:inline-flex">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild className="hidden lg:inline-flex">
                <Link href="/register">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
