"use client";

import { SearchX } from "lucide-react";
import Link from "next/link";
import { BackLink } from "@/components/shared/back-link";
import { EmptyState } from "@/components/shared/empty-state";
import { ProblemNote } from "@/components/shared/problem-note";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApplyPanel } from "@/features/jobs/apply-panel";
import { JobDetails } from "@/features/jobs/job-details";
import { useJob } from "@/features/jobs/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { hasStatus } from "@/lib/api/errors";
import { jobTitle } from "@/lib/seo";

export function JobPage({ id }: { id: number }) {
  const { data: job, error, isPending, refetch } = useJob(id);
  usePageTitle(job && jobTitle(job));

  return (
    <div className="page-x max-w-4xl py-6 lg:py-10">
      <BackLink fallback="/jobs">Back to the jobs</BackLink>
      <div className="mt-4">
        {error || !Number.isInteger(id) ? (
          hasStatus(error, 404) || !Number.isInteger(id) ? (
            <JobGone />
          ) : (
            <ProblemNote error={error} onRetry={() => refetch()} />
          )
        ) : isPending ? (
          <div role="status" className="grid gap-5">
            <span className="sr-only">Loading the job</span>
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        ) : (
          <JobDetails job={job} actions={<ApplyPanel job={job} />} />
        )}
      </div>
    </div>
  );
}

export function JobGone() {
  return (
    <EmptyState
      icon={SearchX}
      title="This job isn't available"
      action={
        <Button asChild>
          <Link href="/jobs">Find other jobs</Link>
        </Button>
      }
    >
      It may have been filled, closed by the company, or the address may be mistyped.
    </EmptyState>
  );
}
