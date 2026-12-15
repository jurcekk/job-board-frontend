"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRouteHistory } from "@/stores/route-history";

/**
 * "Back to …" that returns to the exact previous page (with its filters, page number and scroll position) when
 * that's where the person came from, and otherwise opens `fallback`, e.g. after opening a shared link.
 */
export function BackLink({ fallback, children }: { fallback: string; children: string }) {
  const router = useRouter();
  const previous = useRouteHistory((state) => state.previous);
  const cameFromThere = previous === fallback.split("?")[0];

  return (
    <Link
      href={fallback}
      onClick={(event) => {
        if (cameFromThere) {
          event.preventDefault();
          router.back();
        }
      }}
      className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline hover:underline-offset-4"
    >
      <ArrowLeft className="size-5" aria-hidden="true" />
      {children}
    </Link>
  );
}
