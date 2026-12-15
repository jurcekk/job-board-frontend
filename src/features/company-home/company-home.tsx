"use client";

import { ArrowRight, Briefcase, Mail, Plus, Users } from "lucide-react";
import Link from "next/link";
import { Notice } from "@/components/shared/notice";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { COUNTED_JOBS, isLive, publishBlockers, useMyJobs, useNewestJobsApplicants, useSentInvitations } from "@/features/company/queries";
import { useMyCompany } from "@/features/me/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { timeAgo } from "@/lib/dates";
import { plural } from "@/lib/format";
import { APPLICANT_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

export function CompanyHome() {
  const company = useMyCompany();
  const jobs = useMyJobs();
  const newest = useNewestJobsApplicants(jobs.data);
  const invitations = useSentInvitations();
  usePageTitle("Home");

  if (company.error) return <div className="page-x py-10"><ProblemNote error={company.error} onRetry={() => void company.refetch()} /></div>;
  if (!company.data) return <PageLoading label="Loading your page" />;

  const blockers = publishBlockers(company.data);
  const open = jobs.data?.filter((job) => isLive(job)).length;
  const drafts = jobs.data?.filter((job) => job.status === "DRAFT").length;
  const fresh = newest.every(({ applicants }) => applicants)
    ? newest.reduce((sum, { applicants }) => sum + (applicants?.filter((row) => row.status === "APPLIED").length ?? 0), 0)
    : undefined;
  const waiting = invitations.data?.filter((row) => row.status === "PENDING").length;
  const latest = newest
    .flatMap(({ job, applicants }) => (applicants ?? []).map((applicant) => ({ job, applicant })))
    .sort((a, b) => b.applicant.appliedAt.localeCompare(a.applicant.appliedAt))
    .slice(0, 5);

  return (
    <div className="page-x py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Hello, {company.data.name}</h1>
          <p className="mt-2 text-lg text-muted-foreground">Here&apos;s how your hiring is going.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" size="lg">
            <Link href="/hiring/talent">
              <Users aria-hidden="true" />
              Find people
            </Link>
          </Button>
          <Button asChild variant="marigold" size="lg">
            <Link href="/hiring/jobs/new">
              <Plus aria-hidden="true" />
              Post a job
            </Link>
          </Button>
        </div>
      </div>

      {blockers.length > 0 && (
        <Notice tone="warning" title="One thing before you publish jobs" className="mt-6">
          Add {blockers.join(" and ")} to{" "}
          <Link href="/hiring/profile" className="font-semibold text-primary underline underline-offset-4">
            your company profile
          </Link>
          . Job seekers read it next to each of your jobs.
        </Notice>
      )}

      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        <Tile href="/hiring/jobs" icon={Briefcase} title="Jobs">
          {open === undefined ? "Loading…" : `${open} open${drafts ? `, ${plural(drafts, "draft")}` : ""}`}
        </Tile>
        <Tile href="/hiring/jobs" icon={Users} title="New applicants" highlight={Boolean(fresh)}>
          {fresh === undefined ? "Loading…" : fresh === 0 ? "None waiting for you" : `${plural(fresh, "application")} not opened yet`}
        </Tile>
        <Tile href="/hiring/invitations" icon={Mail} title="Invitations">
          {waiting === undefined ? "Loading…" : waiting === 0 ? "None waiting for an answer" : waiting === 1 ? "1 person hasn't answered yet" : `${waiting} people haven't answered yet`}
        </Tile>
      </ul>

      <p className="mt-3 text-sm text-muted-foreground">Applicant numbers cover your {COUNTED_JOBS} newest open jobs.</p>

      <section aria-labelledby="latest-applicants" className="mt-8 rounded-3xl border bg-card p-5 sm:p-7">
        <h2 id="latest-applicants" className="text-2xl font-bold">
          Latest applications
        </h2>
        {latest.length === 0 ? (
          <p className="mt-3 text-muted-foreground">
            {open ? "No applications yet. They show up here as soon as someone applies." : "Publish a job to start getting applications."}
          </p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {latest.map(({ job, applicant }) => (
              <li key={applicant.id}>
                <Link
                  href={`/hiring/applications/${applicant.id}`}
                  prefetch={false}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-background p-4 hover:bg-muted"
                >
                  <span className="min-w-0 flex-1 basis-48">
                    <span className="block font-bold">
                      {applicant.firstName} {applicant.lastName}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {job.title}, applied {timeAgo(applicant.appliedAt)}
                    </span>
                  </span>
                  <Badge variant={applicant.status === "APPLIED" ? "marigold" : "secondary"}>{APPLICANT_STATUS_LABELS[applicant.status]}</Badge>
                  <ArrowRight className="size-5 text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Tile({ href, icon: Icon, title, highlight, children }: { href: string; icon: typeof Briefcase; title: string; highlight?: boolean; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "flex h-full items-center gap-4 rounded-3xl border bg-card p-5 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none",
          highlight && "border-2 border-marigold",
        )}
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-lg font-bold">{title}</span>
          <span className="block text-muted-foreground">{children}</span>
        </span>
      </Link>
    </li>
  );
}
