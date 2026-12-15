import type { JobSearch } from "@/lib/api/endpoints";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_SORTS,
  SALARY_PERIODS,
  WORK_MODES,
  type ReferenceItem,
} from "@/lib/api/schemas";
import { countryName, isCountryCode } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  JOB_SORT_LABELS,
  SALARY_PERIOD_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/labels";

/** The filters a person can set; paging and sorting aren't filters. */
export type JobFilters = Omit<JobSearch, "page" | "size" | "sort" | "companyId">;

export const PAGE_SIZE = 20;

const oneOf = <T extends string>(values: readonly T[], value: string | null): T | undefined =>
  values.includes(value as T) ? (value as T) : undefined;

const text = (value: string | null, max: number) => value?.trim().slice(0, max) || undefined;

function positive(value: string | null): number | undefined {
  const number = Number(value);
  return value && Number.isFinite(number) && number > 0 ? number : undefined;
}

/**
 * Reads a search from the address bar. Anything unknown or broken is left out instead of sent: a shared link
 * with a typo still shows jobs. The page is counted from 1 in the address, from 0 by the backend.
 */
export function readSearch(params: URLSearchParams): JobSearch & { page: number } {
  const minSalary = positive(params.get("minSalary"));
  const salaryPeriod = oneOf(SALARY_PERIODS, params.get("salaryPeriod"));
  const categoryId = positive(params.get("categoryId"));
  const page = Math.floor(positive(params.get("page")) ?? 1) - 1;
  const country = params.get("country");
  const skills = [...new Set(params.getAll("skills").map((skill) => skill.trim()).filter(Boolean))].slice(0, 10);

  return clean({
    q: text(params.get("q"), 100),
    country: isCountryCode(country) ? country : undefined,
    city: text(params.get("city"), 100),
    workMode: oneOf(WORK_MODES, params.get("workMode")),
    employmentType: oneOf(EMPLOYMENT_TYPES, params.get("employmentType")),
    experienceLevel: oneOf(EXPERIENCE_LEVELS, params.get("experienceLevel")),
    categoryId: categoryId && Number.isInteger(categoryId) ? categoryId : undefined,
    skills: skills.length ? skills : undefined,
    // The backend needs both or neither.
    minSalary: minSalary && salaryPeriod ? minSalary : undefined,
    salaryPeriod: minSalary && salaryPeriod ? salaryPeriod : undefined,
    sort: oneOf(JOB_SORTS, params.get("sort")),
    page,
  });
}

/** The address of a search; the first page and the default sort are left out to keep links short. */
export function searchHref(search: JobSearch, extra: Record<string, string | undefined> = {}): string {
  const params = new URLSearchParams();
  const { page, size: _size, ...rest } = search;
  for (const [key, value] of Object.entries(rest)) {
    if (value === undefined || value === null || value === "") continue;
    if (key === "sort" && value === "NEWEST") continue;
    if (Array.isArray(value)) value.forEach((item) => params.append(key, String(item)));
    else params.set(key, String(value));
  }
  if (page && page > 0) params.set("page", String(page + 1));
  for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

/** Drops empty values, so two equal searches look equal (and share a cache entry). */
export function clean<T extends object>(search: T): T {
  return Object.fromEntries(
    Object.entries(search).filter(([, value]) => value !== undefined && value !== "" && !(Array.isArray(value) && !value.length)),
  ) as T;
}

export interface ActiveFilter {
  key: string;
  label: string;
  /** The search without this filter. */
  without: JobSearch;
}

/** The filters that are on, in words, each with the search that remains when it's taken off. */
export function activeFilters(search: JobSearch, categories: ReferenceItem[] = []): ActiveFilter[] {
  const base: JobSearch = { ...search, page: undefined };
  const drop = (...keys: (keyof JobSearch)[]) => clean(Object.fromEntries(Object.entries(base).filter(([key]) => !keys.includes(key as keyof JobSearch))) as JobSearch);
  const filters: ActiveFilter[] = [];
  if (search.q) filters.push({ key: "q", label: `“${search.q}”`, without: drop("q") });
  if (search.country) filters.push({ key: "country", label: countryName(search.country), without: drop("country") });
  if (search.city) filters.push({ key: "city", label: search.city, without: drop("city") });
  if (search.workMode) filters.push({ key: "workMode", label: WORK_MODE_LABELS[search.workMode], without: drop("workMode") });
  if (search.employmentType) {
    filters.push({ key: "employmentType", label: EMPLOYMENT_TYPE_LABELS[search.employmentType], without: drop("employmentType") });
  }
  if (search.experienceLevel) {
    filters.push({ key: "experienceLevel", label: EXPERIENCE_LEVEL_LABELS[search.experienceLevel], without: drop("experienceLevel") });
  }
  if (search.categoryId) {
    const name = categories.find(({ id }) => id === search.categoryId)?.name ?? "Kind of work";
    filters.push({ key: "categoryId", label: name, without: drop("categoryId") });
  }
  for (const skill of search.skills ?? []) {
    filters.push({
      key: `skill-${skill}`,
      label: skill,
      without: clean({ ...base, skills: search.skills?.filter((other) => other !== skill) }),
    });
  }
  if (search.minSalary && search.salaryPeriod) {
    filters.push({
      key: "minSalary",
      label: `At least ${formatMoney(search.minSalary)} ${SALARY_PERIOD_LABELS[search.salaryPeriod]}`,
      without: drop("minSalary", "salaryPeriod"),
    });
  }
  return filters;
}

export function describeSort(sort: JobSearch["sort"]): string {
  return JOB_SORT_LABELS[sort ?? "NEWEST"];
}
