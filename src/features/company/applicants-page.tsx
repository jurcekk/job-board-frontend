"use client";

import { ChevronRight, Inbox, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BackLink } from "@/components/shared/back-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Segmented } from "@/components/shared/segmented";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApplicants, useOwnJob } from "@/features/company/queries";
import { JobGone } from "@/features/jobs/job-page";
import { usePageTitle } from "@/hooks/use-page-title";
import { hasStatus } from "@/lib/api/errors";
import type { ApplicantSummary, ApplicationStatus } from "@/lib/api/schemas";
import { timeAgo } from "@/lib/dates";
import { initials } from "@/lib/format";
import { APPLICANT_STATUS_LABELS } from "@/lib/labels";

type Show = "all" | "APPLIED" | "ACCEPTED" | "REJECTED";

export const APPLICANT_BADGES: Record<ApplicationStatus, "marigold" | "secondary" | "success" | "outline"> = {
  APPLIED: "marigold",
  REVIEWED: "secondary",
  ACCEPTED: "success",
  REJECTED: "outline",
  WITHDRAWN: "outline",
};

export function ApplicantsPage({ jobId }: { jobId: number }) {
  const job = useOwnJob(jobId);
  const applicants = useApplicants(jobId);
  const [show, setShow] = useState<Show>("all");
  usePageTitle(job.data && `Applicants: ${job.data.title}`);

  if (hasStatus(job.error, 404) || hasStatus(applicants.error, 404)) return <Page><JobGone /></Page>;
  const problem = job.error ?? applicants.error;
  if (problem) return <Page><ProblemNote error={problem} onRetry={() => void Promise.all([job.refetch(), applicants.refetch()])} /></Page>;
  if (!job.data || !applicants.data) return <PageLoading label="Loading the applicants" />;

  const rows = applicants.data;
  const count = (status: Show) => rows.filter((row) => status === "all" || row.status === status).length;
  const shown = rows.filter((row) => show === "all" || row.status === show);

  return (
    <Page>
      <BackLink fallback="/hiring/jobs">Back to your jobs</BackLink>
      <PageHeader
        title={`Who applied to “${job.data.title}”`}
        action={
          <Button asChild variant="outline">
            <Link href={`/hiring/jobs/${jobId}/edit`}>
              <Pencil aria-hidden="true" />
              Change the job
            </Link>
          </Button>
        }
      >
        Opening an application lets the person know you&apos;ve seen it. People who withdrew aren&apos;t listed.
      </PageHeader>

      {rows.length === 0 ? (
        <EmptyState icon={Inbox} title="Nobody has applied yet">
          {job.data.status === "PUBLISHED"
            ? "New applications show up here, and you get an email for each one."
            : "Job seekers can only apply while the job is published."}
        </EmptyState>
      ) : (
        <>
          <div className="mb-6">
            <Segmented
              label="Which applicants to show"
              value={show}
              onChange={setShow}
              options={[
                { value: "all", label: `All (${count("all")})` },
                { value: "APPLIED", label: `New (${count("APPLIED")})` },
                { value: "ACCEPTED", label: `Accepted (${count("ACCEPTED")})` },
                { value: "REJECTED", label: `Not selected (${count("REJECTED")})` },
              ]}
            />
          </div>
          {shown.length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed p-6 text-center text-muted-foreground">Nobody here.</p>
          ) : (
            <ul className="grid gap-3">
              {shown.map((row) => (
                <li key={row.id}>
                  <ApplicantRow row={row} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="page-x max-w-4xl py-8 lg:py-12">{children}</div>;
}

function ApplicantRow({ row }: { row: ApplicantSummary }) {
  const name = `${row.firstName} ${row.lastName}`;
  return (
    // Never prefetched: opening an application tells the applicant it was seen.
    <Link
      href={`/hiring/applications/${row.id}`}
      prefetch={false}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4 transition-colors hover:border-primary sm:flex-nowrap sm:p-5"
    >
      <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary font-heading font-bold text-secondary-foreground">
        {initials(name)}
      </span>
      <span className="min-w-0 flex-1 basis-40">
        <span className="block text-lg font-bold">{name}</span>
        {row.headline && <span className="block text-muted-foreground">{row.headline}</span>}
        <span className="block text-sm text-muted-foreground">Applied {timeAgo(row.appliedAt)}</span>
      </span>
      <Badge variant={APPLICANT_BADGES[row.status]}>{APPLICANT_STATUS_LABELS[row.status]}</Badge>
      <ChevronRight className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
