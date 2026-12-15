"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { ProblemNote } from "@/components/shared/problem-note";
import { Skeleton } from "@/components/ui/skeleton";
import { ApplyPanel } from "@/features/jobs/apply-panel";
import { JobDetails } from "@/features/jobs/job-details";
import { useJob } from "@/features/jobs/queries";

/** The selected job, beside the search results on wide screens. */
export function JobPreview({ id }: { id: number }) {
  const { data: job, error, isPending, refetch } = useJob(id);
  if (error) return <ProblemNote error={error} onRetry={() => refetch()} />;
  if (isPending) {
    return (
      <div role="status" className="grid gap-4">
        <span className="sr-only">Loading the job</span>
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  return (
    <div>
      <Link href={`/jobs/${job.id}`} className="mb-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline underline-offset-4">
        Open the job&apos;s own page
        <ExternalLink className="size-4.5" aria-hidden="true" />
      </Link>
      <JobDetails job={job} variant="preview" actions={<ApplyPanel job={job} />} />
    </div>
  );
}
