import type { UserProfile } from "@/lib/api/schemas";

export interface ProfileStep {
  key: string;
  label: string;
  /** Why it matters, in one short sentence. */
  why: string;
  done: boolean;
  href: string;
}

/** What a job seeker can still do to be ready to apply and to be found, most important first. */
export function profileSteps(profile: UserProfile): ProfileStep[] {
  return [
    { key: "cv", label: "Upload your CV", why: "You need it to apply.", done: profile.cv !== null, href: "/me/profile#cv" },
    { key: "skills", label: "Add your skills", why: "Companies search by skills.", done: profile.skills.length > 0, href: "/me/profile#skills" },
    { key: "headline", label: "Say what you do in one line", why: "It's the first thing companies read.", done: Boolean(profile.headline), href: "/me/profile#about" },
    { key: "experience", label: "Add your work experience", why: "Even short jobs count.", done: profile.experiences.length > 0, href: "/me/profile#experience" },
    { key: "public", label: "Let companies find you", why: "They can invite you to apply.", done: profile.profilePublic, href: "/me/profile#visibility" },
  ];
}
