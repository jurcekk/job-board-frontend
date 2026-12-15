import { clean } from "@/features/jobs/search-params";
import type { TalentSearch } from "@/lib/api/endpoints";
import { isCountryCode } from "@/lib/countries";

export const TALENT_PAGE_SIZE = 20;

const text = (value: string | null, max: number) => value?.trim().slice(0, max) || undefined;

/** Reads a people search from the address; anything broken is left out. Pages count from 1 in the address. */
export function readTalentSearch(params: URLSearchParams): TalentSearch & { page: number } {
  const country = params.get("country");
  const skills = [...new Set(params.getAll("skills").map((skill) => skill.trim()).filter(Boolean))].slice(0, 10);
  const page = Number(params.get("page"));
  return clean({
    q: text(params.get("q"), 100),
    skills: skills.length ? skills : undefined,
    country: isCountryCode(country) ? country : undefined,
    city: text(params.get("city"), 100),
    page: Number.isInteger(page) && page > 1 ? page - 1 : 0,
  });
}

export function talentHref(search: TalentSearch): string {
  const params = new URLSearchParams();
  if (search.q) params.set("q", search.q);
  for (const skill of search.skills ?? []) params.append("skills", skill);
  if (search.country) params.set("country", search.country);
  if (search.city) params.set("city", search.city);
  if (search.page) params.set("page", String(search.page + 1));
  const query = params.toString();
  return query ? `/hiring/talent?${query}` : "/hiring/talent";
}
