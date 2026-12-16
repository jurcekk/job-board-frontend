import type { CompanySearch } from "@/lib/api/endpoints";

export const COMPANIES_PAGE_SIZE = 20;

/** Reads a company search from the address; pages count from 1 there, like on the other searches. */
export function readCompanySearch(params: URLSearchParams): CompanySearch & { page: number } {
  const page = Number(params.get("page"));
  const q = params.get("q")?.trim().slice(0, 100) || undefined;
  return { ...(q ? { q } : {}), page: Number.isInteger(page) && page > 1 ? page - 1 : 0 };
}

export function companiesHref({ q, page }: CompanySearch): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page) params.set("page", String(page + 1));
  const query = params.toString();
  return query ? `/companies?${query}` : "/companies";
}
