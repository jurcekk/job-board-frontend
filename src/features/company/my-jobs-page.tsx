"use client";

import { Briefcase, Eye, Lock, Pencil, Plus, Send, Trash2, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Segmented } from "@/components/shared/segmented";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { COUNTED_JOBS, isLive, publishBlockers, useApplicantCounts, useCloseJob, useDeleteJob, useMyJobs, usePublishJob } from "@/features/company/queries";
import { JobFacts } from "@/features/jobs/job-facts";
import { useMyCompany } from "@/features/me/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { errorMessage } from "@/lib/api/errors";
import type { JobSummary } from "@/lib/api/schemas";
import { closesIn, formatDay, today } from "@/lib/dates";
import { formatPeriodOfPay, formatSalaryRange, plural } from "@/lib/format";

type Show = "all" | "open" | "drafts" | "closed";
type State = "open" | "draft" | "closed" | "expired";

export function jobState(job: JobSummary, day = today()): State {
  if (job.status === "DRAFT") return "draft";
  if (job.status === "CLOSED") return "closed";
  return isLive(job, day) ? "open" : "expired";
}

const STATE_BADGES: Record<State, { label: string; variant: "success" | "secondary" | "outline" | "marigold" }> = {
  open: { label: "Open", variant: "success" },
  draft: { label: "Draft", variant: "marigold" },
  closed: { label: "Closed", variant: "outline" },
  expired: { label: "Last day passed", variant: "outline" },
};

export function MyJobsPage() {
  const jobs = useMyJobs();
  const company = useMyCompany();
  const counts = useApplicantCounts(jobs.data);
  const [show, setShow] = useState<Show>("all");
  usePageTitle("Our jobs");

  const post = (
    <Button asChild size="lg" variant="marigold">
      <Link href="/hiring/jobs/new">
        <Plus aria-hidden="true" />
        Post a job
      </Link>
    </Button>
  );
  const header = (
    <PageHeader title="Our jobs" action={post}>
      Drafts are only visible to you. Open jobs can be found and applied to until their last day.
    </PageHeader>
  );
  if (jobs.error) return <Page>{header}<ProblemNote error={jobs.error} onRetry={() => void jobs.refetch()} /></Page>;
  if (!jobs.data) return <PageLoading label="Loading your jobs" />;

  const blockers = publishBlockers(company.data);
  const day = today();
  const states = jobs.data.map((job) => [job, jobState(job, day)] as const);
  const of = (wanted: Show) =>
    states.filter(([, state]) => wanted === "all" || (wanted === "open" ? state === "open" : wanted === "drafts" ? state === "draft" : state === "closed" || state === "expired"));
  const shown = of(show);

  return (
    <Page>
      {header}
      {blockers.length > 0 && (
        <Notice tone="warning" title="Before you can publish jobs" className="mb-6">
          Add {blockers.join(" and ")} to{" "}
          <Link href="/hiring/profile" className="font-semibold text-primary underline underline-offset-4">
            your company profile
          </Link>
          .
        </Notice>
      )}
      {jobs.data.length === 0 ? (
        <EmptyState icon={Briefcase} title="No jobs yet" action={post}>
          Post your first job in four short steps. You can save it as a draft and publish it later.
        </EmptyState>
      ) : (
        <>
          <div className="mb-6">
            <Segmented
              label="Which jobs to show"
              value={show}
              onChange={setShow}
              options={[
                { value: "all", label: `All (${jobs.data.length})` },
                { value: "open", label: `Open (${of("open").length})` },
                { value: "drafts", label: `Drafts (${of("drafts").length})` },
                { value: "closed", label: `Closed (${of("closed").length})` },
              ]}
            />
          </div>
          {shown.length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed p-6 text-center text-muted-foreground">No jobs here.</p>
          ) : (
            <ul className="grid gap-4">
              <AnimatePresence initial={false}>
                {shown.map(([job, state]) => (
                  <motion.li key={job.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}>
                    <JobRow job={job} state={state} count={counts.get(job.id)} canPublish={blockers.length === 0} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          <p className="mt-6 text-sm text-muted-foreground">Applicant numbers are shown for your {COUNTED_JOBS} newest open jobs.</p>
        </>
      )}
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="page-x max-w-5xl py-8 lg:py-12">{children}</div>;
}

function JobRow({ job, state, count, canPublish }: { job: JobSummary; state: State; count?: { all: number; fresh: number }; canPublish: boolean }) {
  const publish = usePublishJob();
  const close = useCloseJob();
  const remove = useDeleteJob();
  const badge = STATE_BADGES[state];
  // Publishing needs a last day that's still ahead; the form explains how to choose one.
  const pastLastDay = job.expirationDate <= today();
  const fail = (error: unknown) => {
    toast.error(errorMessage(error));
    throw error;
  };

  return (
    <article aria-labelledby={`job-${job.id}`} className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`job-${job.id}`} className="text-xl font-bold">
            {job.title}
          </h2>
          <p className="mt-1 font-semibold text-primary">
            {formatSalaryRange(job.salary)} {formatPeriodOfPay(job.salary.period)}
          </p>
        </div>
        <Badge variant={badge.variant}>{badge.label}</Badge>
      </div>
      <JobFacts job={job} className="mt-3" />
      <p className="mt-3 text-sm text-muted-foreground">
        {state === "open" && closesIn(job.expirationDate)}
        {state === "expired" && "Job seekers can't see it. Change the last day to apply to open it again."}
        {state === "draft" && "Only you can see it."}
        {state === "closed" && (pastLastDay ? "Job seekers can't see it. To open it again, change the last day to apply." : "Job seekers can't see it. You can open it again.")}
        {state === "draft" && pastLastDay && " Choose a new last day to apply before publishing."}
      </p>
      {count && (
        <p className="mt-2 flex items-center gap-2 font-semibold">
          <Users className="size-5 text-primary" aria-hidden="true" />
          {plural(count.all, "applicant")}
          {count.fresh > 0 && <Badge variant="marigold">{count.fresh} new</Badge>}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {state !== "draft" && (
          <Button asChild size="sm">
            <Link href={`/hiring/jobs/${job.id}/applicants`} aria-label={`See who applied to ${job.title}`}>
              <Users aria-hidden="true" />
              See who applied
            </Link>
          </Button>
        )}
        <Button asChild variant="outline" size="sm">
          <Link href={`/hiring/jobs/${job.id}/edit`} aria-label={`Change ${job.title}`}>
            <Pencil aria-hidden="true" />
            Change
          </Link>
        </Button>
        {state === "open" && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/jobs/${job.id}`} aria-label={`See the public page of ${job.title}`}>
              <Eye aria-hidden="true" />
              See the public page
            </Link>
          </Button>
        )}
        {(state === "draft" || state === "closed") && !pastLastDay && (
          <ConfirmButton
            aria-label={`${state === "draft" ? "Publish" : "Open again"} ${job.title}`}
            title={state === "draft" ? `Publish “${job.title}”?` : `Open “${job.title}” again?`}
            description={
              canPublish
                ? `Job seekers can find it and apply until ${formatDay(job.expirationDate)}.`
                : "First add the missing details to your company profile."
            }
            confirm={state === "draft" ? "Yes, publish it" : "Yes, open it"}
            cancel="Not now"
            destructive={false}
            busyLabel="Publishing…"
            onConfirm={() =>
              publish.mutateAsync(job.id).then(() => toast.success(state === "draft" ? "The job is published." : "The job is open again."), fail)
            }
          >
            <Send aria-hidden="true" />
            {state === "draft" ? "Publish" : "Open again"}
          </ConfirmButton>
        )}
        {state === "open" && (
          <ConfirmButton
            aria-label={`Close ${job.title}`}
            title={`Close “${job.title}”?`}
            description="Job seekers can't find it or apply any more. You still see who applied, and you can open it again."
            confirm="Yes, close it"
            busyLabel="Closing…"
            onConfirm={() => close.mutateAsync(job.id).then(() => toast.success("The job is closed."), fail)}
          >
            <Lock aria-hidden="true" />
            Close
          </ConfirmButton>
        )}
        <ConfirmButton
          variant="ghost"
          aria-label={`Delete ${job.title}`}
          title={`Delete “${job.title}” for good?`}
          description="It disappears from the site, with its list of applicants. People who applied see it as removed. This can't be undone."
          confirm="Yes, delete it"
          busyLabel="Deleting…"
          onConfirm={() => remove.mutateAsync(job.id).then(() => toast.success("The job is deleted."), fail)}
        >
          <Trash2 aria-hidden="true" />
          Delete
        </ConfirmButton>
      </div>
    </article>
  );
}
