import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/shared/page-loading";
import { CompaniesPage } from "@/features/companies/companies-page";
import { COMPANIES_PAGE_SIZE, readCompanySearch } from "@/features/companies/search-params";
import { jobKeys } from "@/features/jobs/queries";
import { loadHiringCompanies } from "@/lib/api/server-data";

export const metadata: Metadata = {
  title: "Companies that are hiring",
  description: "Companies across the European Union with open jobs right now, each with the salary on every job.",
  alternates: { canonical: "/companies" },
};

/** The list arrives with the first companies in it, read on the server (see the job page). */
export default async function Page({ searchParams }: PageProps<"/companies">) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    for (const one of [value].flat()) if (one !== undefined) params.append(name, one);
  }
  const search = { ...readCompanySearch(params), size: COMPANIES_PAGE_SIZE };
  const companies = await loadHiringCompanies(search);

  const queryClient = new QueryClient();
  if (companies.status === "found") queryClient.setQueryData(jobKeys.hiringCompanies(search), companies.data);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<PageLoading label="Loading companies" />}>
        <CompaniesPage />
      </Suspense>
    </HydrationBoundary>
  );
}
