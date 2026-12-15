import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type JobSearch } from "@/lib/api/endpoints";

export const jobKeys = {
  search: (search: JobSearch) => ["jobs", "search", search] as const,
  categories: ["categories"] as const,
};

export function useJobSearch(search: JobSearch) {
  return useQuery({
    queryKey: jobKeys.search(search),
    queryFn: ({ signal }) => api.searchJobs(search, signal),
    // While new results load, the old ones stay, so the page doesn't jump.
    placeholderData: keepPreviousData,
  });
}

export function useCategories() {
  return useQuery({ queryKey: jobKeys.categories, queryFn: api.categories, staleTime: Infinity });
}
