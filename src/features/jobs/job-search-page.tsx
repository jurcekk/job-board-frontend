"use client";

import { History, Search, SearchX, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, type FormEvent } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { ProblemNote } from "@/components/shared/problem-note";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterForm } from "@/features/jobs/filter-form";
import { FilterSheet } from "@/features/jobs/filter-sheet";
import { JobCard } from "@/features/jobs/job-card";
import { JobPreview } from "@/features/jobs/job-preview";
import { useCategories, useJobSearch } from "@/features/jobs/queries";
import { activeFilters, clean, PAGE_SIZE, readSearch, searchHref, type JobFilters } from "@/features/jobs/search-params";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { JobSearch } from "@/lib/api/endpoints";
import { JOB_SORTS, type JobSort } from "@/lib/api/schemas";
import { COUNTRIES, countryName } from "@/lib/countries";
import { plural } from "@/lib/format";
import { JOB_SORT_LABELS } from "@/lib/labels";
import { useRecentSearches } from "@/stores/recent-searches";

export function JobSearchPage() {
  const params = useSearchParams();
  const router = useRouter();
  const search = useMemo(() => readSearch(params), [params]);
  const { page, sort, ...filters } = search;
  const { data, error, isPending, isPlaceholderData, refetch } = useJobSearch({ ...search, size: PAGE_SIZE });
  const { data: categories } = useCategories();
  const remember = useRecentSearches((state) => state.remember);
  // Beside the list there's only room for a preview on wide screens.
  const wide = useMediaQuery("(min-width: 80rem)");
  const selectedId = Number(params.get("job")) || data?.content[0]?.id;
  const chips = activeFilters(search, categories);

  /** Filters replace the address (Back leaves the search); a new search or page adds to it. */
  function show(next: JobSearch, how: "push" | "replace" = "replace") {
    const href = searchHref(clean(next));
    if (how === "push") router.push(href);
    else router.replace(href, { scroll: false });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const q = String(form.get("q") ?? "").trim() || undefined;
    const country = String(form.get("country") ?? "") || undefined;
    if (q) remember({ q, country });
    show({ ...filters, sort, q, country }, "push");
  }

  return (
    <div className="page-x py-8 lg:py-10">
      <h1 className="text-4xl font-extrabold tracking-tight">Find jobs</h1>

      {/* key: when the address changes (a chip removed, Back pressed), the boxes show it. */}
      <form
        key={`${search.q}-${search.country}`}
        role="search"
        onSubmit={submit}
        className="mt-6 grid gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5"
      >
        <div className="grid gap-2">
          <Label htmlFor="search-q">What work?</Label>
          <Input id="search-q" name="q" type="search" defaultValue={search.q} placeholder="Job title, skill or company" maxLength={100} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="search-country">Where?</Label>
          <NativeSelect id="search-country" name="country" defaultValue={search.country ?? ""}>
            <NativeSelectOption value="">Anywhere in the EU</NativeSelectOption>
            {COUNTRIES.map(({ code, name }) => (
              <NativeSelectOption key={code} value={code}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit" size="lg" className="min-h-12">
          <Search aria-hidden="true" />
          Search
        </Button>
      </form>

      <RecentSearches hidden={chips.length > 0} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[16rem_1fr] xl:grid-cols-[16rem_minmax(0,1fr)_minmax(0,1.15fr)]">
        <aside aria-label="Filters" className="hidden lg:block">
          <h2 className="mb-5 text-2xl font-bold">Filters</h2>
          <FilterForm value={filters} onChange={(patch) => show({ ...filters, ...patch, sort })} />
        </aside>

        <section aria-labelledby="results" className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="results" aria-live="polite" className="text-2xl font-bold">
              {data ? (data.totalElements ? plural(data.totalElements, "job") : "No jobs") : "Jobs"}
            </h2>
            <div className="flex flex-wrap gap-2">
              <FilterSheet filters={filters} count={chips.length} onApply={(next) => show({ ...next, sort })} />
              <NativeSelect
                aria-label="Order"
                value={sort ?? "NEWEST"}
                onChange={(event) => show({ ...filters, sort: event.target.value as JobSort })}
                className="w-auto"
              >
                {JOB_SORTS.map((option) => (
                  <NativeSelectOption key={option} value={option}>
                    {JOB_SORT_LABELS[option]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>

          {chips.length > 0 && (
            <ul aria-label="Filters that are on" className="mt-4 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li key={chip.key}>
                  <button
                    type="button"
                    onClick={() => show({ ...chip.without, sort })}
                    className="flex min-h-11 items-center gap-1.5 rounded-full border-2 border-primary/30 bg-secondary py-1 pr-2 pl-4 font-medium text-secondary-foreground hover:border-primary focus-visible:ring-4 focus-visible:ring-ring/60 focus-visible:outline-none"
                  >
                    {chip.label}
                    <X className="size-5" aria-hidden="true" />
                    <span className="sr-only">: remove this filter</span>
                  </button>
                </li>
              ))}
              {chips.length > 1 && (
                <li>
                  <Button variant="link" onClick={() => show({ sort })}>
                    Clear all
                  </Button>
                </li>
              )}
            </ul>
          )}

          <div className="mt-5">
            {error ? (
              <ProblemNote error={error} onRetry={() => refetch()} />
            ) : isPending ? (
              <div role="status" className="grid gap-4">
                <span className="sr-only">Loading jobs</span>
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-52 rounded-2xl" />
                ))}
              </div>
            ) : data.content.length === 0 ? (
              <NoResults filters={filters} onClear={() => show({ sort })} />
            ) : (
              <>
                <ul className={isPlaceholderData ? "grid gap-4 opacity-60 transition-opacity" : "grid gap-4 transition-opacity"}>
                  <AnimatePresence initial={false} mode="popLayout">
                    {data.content.map((job, index) => (
                      <motion.li
                        key={job.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(index, 8) * 0.04 }}
                      >
                        <JobCard
                          job={job}
                          href={wide ? searchHref(search, { job: String(job.id) }) : undefined}
                          selected={wide && job.id === selectedId}
                        />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="mt-8">
                  <Pagination page={page} totalPages={data.totalPages} hrefFor={(target) => searchHref({ ...search, page: target })} />
                </div>
              </>
            )}
          </div>
        </section>

        {wide && selectedId && (
          <aside aria-label="Selected job" className="hidden xl:block">
            <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-3xl border bg-card p-6">
              <JobPreview id={selectedId} />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function NoResults({ filters, onClear }: { filters: JobFilters; onClear: () => void }) {
  const anything = Object.keys(filters).length > 0;
  return (
    <EmptyState
      icon={SearchX}
      title="No jobs match all of this"
      action={anything && <Button onClick={onClear}>Clear all filters</Button>}
    >
      {anything ? "Try removing a filter or two: each one leaves fewer jobs." : "There are no open jobs right now. Please look again soon."}
    </EmptyState>
  );
}

function RecentSearches({ hidden }: { hidden: boolean }) {
  const { searches, forget } = useRecentSearches();
  if (hidden || searches.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
      <p className="flex items-center gap-1.5 text-muted-foreground">
        <History className="size-5" aria-hidden="true" />
        Your recent searches:
      </p>
      <ul className="contents">
        {searches.map(({ q, country }) => (
          <li key={`${q}-${country}`}>
            <Link
              href={searchHref({ q, country })}
              className="flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
            >
              {q}
              {country && ` in ${countryName(country)}`}
            </Link>
          </li>
        ))}
      </ul>
      <Button variant="ghost" size="sm" onClick={forget}>
        Forget them
      </Button>
    </div>
  );
}
