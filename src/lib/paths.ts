import type { Role } from "@/lib/api/schemas";

/** Where each kind of account starts. */
export const HOME_OF: Record<Role, string> = { USER: "/me", COMPANY: "/hiring" };

/**
 * A "next" address to return to after logging in, only if it points inside this site. "//evil.example" and
 * "https://…" would send people elsewhere, so they're ignored.
 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

export function loginHref(next?: string): string {
  return next ? `/login?next=${encodeURIComponent(next)}` : "/login";
}
