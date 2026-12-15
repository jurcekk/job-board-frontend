"use client";

import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageLoading } from "@/components/shared/page-loading";
import { Button } from "@/components/ui/button";
import type { Role } from "@/lib/api/schemas";
import { HOME_OF, loginHref } from "@/lib/paths";
import { useSessionStore, useVisitor } from "@/stores/session";

const FOR_WHOM: Record<Role, string> = { USER: "job seekers", COMPANY: "companies" };

/**
 * Shows its pages only to someone logged in (with the given role). Guests go to the login page, which brings
 * them back here afterwards. The backend checks every request anyway: this only spares people a page of errors.
 */
export function RequireLogin({ role, children }: { role?: Role; children: ReactNode }) {
  const visitor = useVisitor();
  const router = useRouter();
  const pathname = usePathname();

  const wasIn = useRef(false);

  useEffect(() => {
    if (visitor.status === "in") wasIn.current = true;
    if (visitor.status !== "guest") return;
    // Logged out on purpose (here or in another tab): home. Never logged in, or the hour ran out: log in and come back.
    if (wasIn.current && !useSessionStore.getState().expired) router.replace("/");
    else router.replace(loginHref(pathname + window.location.search));
  }, [visitor.status, router, pathname]);

  if (visitor.status !== "in") return <PageLoading />;
  if (role && visitor.role !== role) {
    return (
      <div className="page-x py-14">
        <EmptyState
          icon={LockKeyhole}
          title={`This page is for ${FOR_WHOM[role]}`}
          action={
            <Button asChild>
              <Link href={HOME_OF[visitor.role]}>Go to your home page</Link>
            </Button>
          }
        >
          You&apos;re logged in with a {visitor.role === "USER" ? "job seeker" : "company"} account.
        </EmptyState>
      </div>
    );
  }
  return children;
}
