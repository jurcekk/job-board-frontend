"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { CompanyMark } from "@/components/shared/company-mark";
import { Badge } from "@/components/ui/badge";
import { JobFacts } from "@/features/jobs/job-facts";
import { SaveButton } from "@/features/jobs/save-button";
import { useApplicationFor } from "@/features/me/queries";
import type { JobSummary } from "@/lib/api/schemas";
import { closesIn, daysBetween, timeAgo, today } from "@/lib/dates";
import { formatPeriodOfPay, formatSalaryRange } from "@/lib/format";
import { APPLICATION_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

interface JobCardProps {
  job: JobSummary;
  /** Defaults to the job's own page. */
  href?: string;
  /** Marked as the one shown beside the list. */
  selected?: boolean;
  headingLevel?: "h2" | "h3";
}

/** One job in a list. The whole card can be clicked; the title is the link for screen readers. */
export function JobCard({ job, href = `/jobs/${job.id}`, selected = false, headingLevel: Heading = "h2" }: JobCardProps) {
  const application = useApplicationFor(job.id);
  const daysLeft = daysBetween(today(), job.expirationDate);
  const applied = application && application.status !== "WITHDRAWN";

  return (
    <article
      className={cn(
        "group relative rounded-2xl border-2 bg-card p-4 transition-[border-color,box-shadow] hover:border-primary/60 hover:shadow-md sm:p-5",
        selected ? "border-primary shadow-md" : "border-border",
      )}
    >
      <div className="flex items-start gap-3.5">
        <CompanyMark company={job.company} />
        <div className="min-w-0 flex-1">
          <Heading className="text-xl leading-snug font-bold">
            <Link
              href={href}
              scroll={!selected}
              aria-current={selected ? "true" : undefined}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-ring/60"
            >
              {job.title}
            </Link>
          </Heading>
          <p className="text-muted-foreground">{job.company.name}</p>
        </div>
      </div>

      <p className="mt-3 font-heading text-2xl leading-tight font-bold text-primary">
        <span className="whitespace-nowrap">{formatSalaryRange(job.salary)}</span>{" "}
        <span className="text-base font-medium whitespace-nowrap text-foreground">{formatPeriodOfPay(job.salary.period)}</span>
      </p>
      <JobFacts job={job} className="mt-2" />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {applied ? (
            <Badge variant="secondary" className="font-semibold">
              <CircleCheck aria-hidden="true" />
              You applied: {APPLICATION_STATUS_LABELS[application.status].toLowerCase()}
            </Badge>
          ) : (
            job.publishedAt && <span>Posted {timeAgo(job.publishedAt)}</span>
          )}
          {daysLeft <= 7 && daysLeft >= 0 && (
            <Badge className="bg-marigold-soft font-semibold text-warning">{closesIn(job.expirationDate)}</Badge>
          )}
        </div>
        {/* Above the card's link, so it can be pressed on its own. */}
        <SaveButton job={job} className="relative z-10" />
      </div>
    </article>
  );
}
