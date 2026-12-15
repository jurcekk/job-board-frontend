import {
  Bookmark,
  Briefcase,
  Building2,
  House,
  LogIn,
  Mail,
  Search,
  Send,
  UserPlus,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/api/schemas";

export interface NavItem {
  href: string;
  label: string;
  /** For the bar at the bottom of phones, where five of them share one row. */
  short: string;
  icon: LucideIcon;
}

const findJobs: NavItem = { href: "/jobs", label: "Find jobs", short: "Jobs", icon: Search };

export const GUEST_LINKS: NavItem[] = [
  findJobs,
  { href: "/#for-companies", label: "For companies", short: "Hiring", icon: Building2 },
];

export const GUEST_BAR: NavItem[] = [
  { href: "/", label: "Home", short: "Home", icon: House },
  findJobs,
  { href: "/login", label: "Log in", short: "Log in", icon: LogIn },
  { href: "/register", label: "Sign up", short: "Sign up", icon: UserPlus },
];

export const ROLE_LINKS: Record<Role, NavItem[]> = {
  USER: [
    { href: "/me", label: "Home", short: "Home", icon: House },
    findJobs,
    { href: "/me/saved", label: "Saved jobs", short: "Saved", icon: Bookmark },
    { href: "/me/applications", label: "Applications", short: "Applied", icon: Send },
    { href: "/me/invitations", label: "Invitations", short: "Invites", icon: Mail },
  ],
  COMPANY: [
    { href: "/hiring", label: "Home", short: "Home", icon: House },
    { href: "/hiring/jobs", label: "Our jobs", short: "Jobs", icon: Briefcase },
    { href: "/hiring/talent", label: "Find people", short: "People", icon: Users },
    { href: "/hiring/invitations", label: "Invitations", short: "Invites", icon: Mail },
  ],
};

export const PROFILE_LINK: Record<Role, NavItem> = {
  USER: { href: "/me/profile", label: "My profile", short: "Profile", icon: UserRound },
  COMPANY: { href: "/hiring/profile", label: "Company profile", short: "Company", icon: Building2 },
};

/** Home pages hold the other pages of their area, so they're only current when they're the page itself. */
const HOMES = new Set(["/", "/me", "/hiring"]);

/** The one item to mark as current: the longest address that starts the current one. */
export function activeHref(pathname: string, items: NavItem[]): string | null {
  const matches = items
    .map(({ href }) => href)
    .filter((href) => pathname === href || (!HOMES.has(href) && pathname.startsWith(`${href}/`)));
  return matches.sort((a, b) => b.length - a.length)[0] ?? null;
}
