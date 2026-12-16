"use client";

import { Building2, MapPin, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CompanyMark } from "@/components/shared/company-mark";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { ProblemNote } from "@/components/shared/problem-note";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COMPANIES_PAGE_SIZE, companiesHref, readCompanySearch } from "@/features/companies/search-params";
import { useHiringCompanies } from "@/features/jobs/queries";
import type { HiringCompany } from "@/lib/api/schemas";
import { formatPlace, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The companies that are hiring right now, the ones with the most open jobs first. */
export function CompaniesPage() {
  const params = useSearchParams();
  const search = readCompanySearch(params);
  const results = useHiringCompanies({ ...search, size: COMPANIES_PAGE_SIZE });

  return (
    <div className="page-x max-w-5xl py-8 lg:py-12">
      <PageHeader title="Companies that are hiring">
        Every company here has at least one open job, with the salary on it.
      </PageHeader>

      <NameSearch key={search.q ?? ""} q={search.q} />

      <section aria-labelledby="companies-count" className="mt-8">
        <h2 id="companies-count" aria-live="polite" className="mb-4 text-2xl font-bold">
          {results.data ? plural(results.data.totalElements, "company", "companies") : "Searching…"}
        </h2>
        {results.error ? (
          <ProblemNote error={results.error} onRetry={() => void results.refetch()} />
        ) : results.data?.content.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={search.q ? `No hiring company has “${search.q}” in its name` : "No company is hiring right now"}
            action={
              <Button asChild variant="outline">
                <Link href="/jobs">Search the jobs instead</Link>
              </Button>
            }
          >
            Companies show up here as soon as they publish a job.
          </EmptyState>
        ) : results.data ? (
          <ul className={cn("grid gap-4 sm:grid-cols-2", results.isPlaceholderData && "opacity-60 transition-opacity")}>
            <AnimatePresence initial={false} mode="popLayout">
              {results.data.content.map((company, index) => (
                <motion.li
                  key={company.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index, 8) * 0.03 }}
                >
                  <CompanyCard company={company} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : null}
        {results.data && (
          <div className="mt-6">
            <Pagination
              page={search.page}
              totalPages={results.data.totalPages}
              hrefFor={(page) => companiesHref({ ...search, page })}
            />
          </div>
        )}
      </section>
    </div>
  );
}

function NameSearch({ q }: { q?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState(q ?? "");
  return (
    <form
      role="search"
      aria-label="Companies"
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        router.push(companiesHref({ q: draft.trim() || undefined }));
      }}
    >
      <label className="grid min-w-0 flex-1 basis-64 gap-2">
        <span className="font-semibold">Company name</span>
        <Input type="search" value={draft} maxLength={100} onChange={(event) => setDraft(event.target.value)} />
      </label>
      <Button type="submit">
        <Search aria-hidden="true" />
        Search
      </Button>
    </form>
  );
}

function CompanyCard({ company }: { company: HiringCompany }) {
  const place = formatPlace(company.city, company.country);
  return (
    <Link
      href={`/companies/${company.id}`}
      className="group flex h-full items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary focus-visible:ring-4 focus-visible:ring-ring/60 focus-visible:outline-none"
    >
      <CompanyMark company={company} className="size-14 shrink-0 rounded-xl text-lg" />
      <div className="min-w-0">
        <p className="text-lg font-bold group-hover:text-primary">{company.name}</p>
        {company.industry && <p className="text-muted-foreground">{company.industry.name}</p>}
        {place && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {place}
          </p>
        )}
        <p className="mt-1 font-semibold text-primary">{plural(company.openJobs, "open job")}</p>
      </div>
    </Link>
  );
}
