import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type CompanySearch, type JobSearch } from "@/lib/api/endpoints";

export const jobKeys = {
  search: (search: JobSearch) => ["jobs", "search", search] as const,
  job: (id: number) => ["jobs", id] as const,
  categories: ["categories"] as const,
  industries: ["industries"] as const,
  skills: (q: string) => ["skills", q] as const,
  company: (id: number) => ["companies", id] as const,
  hiringCompanies: (search: CompanySearch) => ["companies", "hiring", search] as const,
  companyJobs: (id: number) => ["companies", id, "jobs"] as const,
};

export function useJobSearch(search: JobSearch, { enabled = true } = {}) {
  return useQuery({
    queryKey: jobKeys.search(search),
    queryFn: ({ signal }) => api.searchJobs(search, signal),
    // While new results load, the old ones stay, so the page doesn't jump.
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useJob(id: number) {
  return useQuery({ queryKey: jobKeys.job(id), queryFn: () => api.job(id), enabled: Number.isInteger(id) && id > 0 });
}

export function useCategories() {
  return useQuery({ queryKey: jobKeys.categories, queryFn: api.categories, staleTime: Infinity });
}

export function useIndustries() {
  return useQuery({ queryKey: jobKeys.industries, queryFn: api.industries, staleTime: Infinity });
}

/** Skill names that start with what was typed, for suggestions. */
export function useSkillSuggestions(q: string) {
  const prefix = q.trim();
  return useQuery({
    queryKey: jobKeys.skills(prefix.toLowerCase()),
    queryFn: ({ signal }) => api.skills(prefix, signal),
    enabled: prefix.length > 0,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

/** Companies with open jobs (see api.hiringCompanies). */
export function useHiringCompanies(search: CompanySearch) {
  return useQuery({
    queryKey: jobKeys.hiringCompanies(search),
    queryFn: ({ signal }) => api.hiringCompanies(search, signal),
    placeholderData: keepPreviousData,
  });
}

export function useCompany(id: number) {
  return useQuery({ queryKey: jobKeys.company(id), queryFn: () => api.company(id), enabled: Number.isInteger(id) && id > 0 });
}

export function useCompanyJobs(id: number) {
  return useQuery({
    queryKey: jobKeys.companyJobs(id),
    queryFn: () => api.companyJobs(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}
