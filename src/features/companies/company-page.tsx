"use client";

import { Building2, ExternalLink, Factory, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { CompanyMark } from "@/components/shared/company-mark";
import { EmptyState } from "@/components/shared/empty-state";
import { ProblemNote } from "@/components/shared/problem-note";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { JobCard } from "@/features/jobs/job-card";
import { useCompany, useCompanyJobs } from "@/features/jobs/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { hasStatus } from "@/lib/api/errors";
import { formatPlace, plural } from "@/lib/format";
import { COMPANY_SIZE_LABELS } from "@/lib/labels";

export function CompanyPage({ id }: { id: number }) {
  const { data: company, error, isPending, refetch } = useCompany(id);
  usePageTitle(company && `Jobs at ${company.name}`);

  if (error || !Number.isInteger(id)) {
    return (
      <div className="page-x py-10">
        {hasStatus(error, 404) || !Number.isInteger(id) ? (
          <EmptyState
            icon={Building2}
            title="This company isn't on Job Board"
            action={
              <Button asChild>
                <Link href="/jobs">Find jobs</Link>
              </Button>
            }
          >
            It may have closed its account, or the address may be mistyped.
          </EmptyState>
        ) : (
          <ProblemNote error={error} onRetry={() => refetch()} />
        )}
      </div>
    );
  }

  if (isPending) {
    return (
      <div role="status" className="page-x grid max-w-4xl gap-5 py-10">
        <span className="sr-only">Loading the company</span>
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  const place = formatPlace(company.city, company.country);
  return (
    <div className="page-x max-w-4xl py-8 lg:py-12">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <CompanyMark company={company} className="size-20 rounded-2xl text-2xl" />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{company.name}</h1>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
            {company.industry && (
              <li className="flex items-center gap-1.5">
                <Factory className="size-5" aria-hidden="true" />
                {company.industry.name}
              </li>
            )}
            {company.companySize && (
              <li className="flex items-center gap-1.5">
                <Users className="size-5" aria-hidden="true" />
                {COMPANY_SIZE_LABELS[company.companySize]}
              </li>
            )}
            {place && (
              <li className="flex items-center gap-1.5">
                <MapPin className="size-5" aria-hidden="true" />
                {place}
              </li>
            )}
          </ul>
        </div>
      </header>

      {company.websiteUrl && (
        <a
          href={company.websiteUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline underline-offset-4"
        >
          Visit their website
          <ExternalLink className="size-4.5" aria-hidden="true" />
          {" "}<span className="sr-only">(opens in a new tab)</span>
        </a>
      )}

      {company.description && (
        <section className="mt-8">
          <h2 className="text-2xl font-bold">About {company.name}</h2>
          <p className="mt-3 leading-relaxed whitespace-pre-line">{company.description}</p>
        </section>
      )}

      <CompanyJobs id={id} name={company.name} />
    </div>
  );
}

function CompanyJobs({ id, name }: { id: number; name: string }) {
  const { data: jobs, error, isPending, refetch } = useCompanyJobs(id);
  return (
    <section aria-labelledby="company-jobs" className="mt-10">
      <h2 id="company-jobs" className="text-2xl font-bold">
        {jobs ? `Open jobs (${jobs.length})` : "Open jobs"}
      </h2>
      <div className="mt-4">
        {error ? (
          <ProblemNote error={error} onRetry={() => refetch()} />
        ) : isPending ? (
          <Skeleton className="h-52 rounded-2xl" />
        ) : jobs.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed p-6 text-center text-muted-foreground">
            {name} has no open jobs right now.
          </p>
        ) : (
          <ul className="grid gap-4" aria-label={`${plural(jobs.length, "open job")} at ${name}`}>
            {jobs.map((job) => (
              <li key={job.id}>
                <JobCard job={job} headingLevel="h3" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
