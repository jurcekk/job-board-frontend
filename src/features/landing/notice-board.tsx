"use client";

import { MapPin } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { CompanyMark } from "@/components/shared/company-mark";
import { ProblemNote } from "@/components/shared/problem-note";
import { Skeleton } from "@/components/ui/skeleton";
import { useJobSearch } from "@/features/jobs/queries";
import type { JobSummary } from "@/lib/api/schemas";
import { timeAgo } from "@/lib/dates";
import { formatPeriodOfPay, formatPlace, formatSalaryRange, plural } from "@/lib/format";
import { WORK_MODE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** How each card hangs: nobody pins three cards perfectly straight. */
const PINNED = [
  { rotate: -1.6, place: "lg:mr-14" },
  { rotate: 1.3, place: "lg:ml-14" },
  { rotate: -0.8, place: "lg:mr-8 lg:ml-4" },
];

/** The newest jobs, pinned to a green notice board. */
export function NoticeBoard() {
  const { data, error, isPending, refetch } = useJobSearch({ size: PINNED.length });

  return (
    <section
      aria-labelledby="newest-jobs"
      className="baize rounded-3xl border-8 border-frame p-5 text-board-foreground shadow-lg sm:p-7"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="newest-jobs" className="text-2xl font-bold">
          Just pinned up
        </h2>
        {data && data.totalElements > 0 && (
          <Link href="/jobs" className="flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4">
            See all {plural(data.totalElements, "open job")}
          </Link>
        )}
      </div>

      {error ? (
        <ProblemNote error={error} onRetry={() => refetch()} className="text-foreground" />
      ) : isPending ? (
        <div role="status" className="grid gap-6">
          <span className="sr-only">Loading the newest jobs</span>
          {PINNED.map(({ place }, index) => (
            <Skeleton key={index} className={cn("h-36 rounded-xl bg-paper/40", place)} />
          ))}
        </div>
      ) : data.content.length === 0 ? (
        <p>No open jobs at the moment. New ones appear here as soon as companies post them.</p>
      ) : (
        <ul className="grid gap-6">
          {data.content.map((job, index) => (
            <PinnedJob key={job.id} job={job} index={index} />
          ))}
        </ul>
      )}
    </section>
  );
}

function PinnedJob({ job, index }: { job: JobSummary; index: number }) {
  const { rotate, place } = PINNED[index % PINNED.length];
  return (
    <motion.li
      className={cn("relative", place)}
      initial={{ opacity: 0, y: -28, rotate: rotate * 4 }}
      animate={{ opacity: 1, y: 0, rotate }}
      whileHover={{ rotate: 0, y: -3 }}
      transition={{ type: "spring", stiffness: 170, damping: 15, delay: index * 0.12 }}
    >
      {/* The pin */}
      <span
        aria-hidden="true"
        className="absolute -top-2.5 left-1/2 z-10 size-5 -translate-x-1/2 rounded-full bg-marigold shadow-[inset_-2px_-2px_3px_rgb(0_0_0/25%),0_3px_4px_rgb(0_0_0/35%)]"
      />
      <Link
        href={`/jobs/${job.id}`}
        className="block rounded-xl bg-paper p-4 pt-5 text-foreground shadow-md transition-shadow hover:shadow-xl focus-visible:outline-marigold sm:p-5"
      >
        <div className="flex items-start gap-3.5">
          <CompanyMark company={job.company} />
          <div className="min-w-0">
            <h3 className="text-lg font-bold">{job.title}</h3>
            <p className="text-sm text-muted-foreground">
              {job.company.name}
              {job.publishedAt && `, posted ${timeAgo(job.publishedAt)}`}
            </p>
          </div>
        </div>
        <p className="mt-3 font-heading text-2xl leading-tight font-bold text-primary">
          <span className="whitespace-nowrap">{formatSalaryRange(job.salary)}</span>{" "}
          <span className="text-base font-medium whitespace-nowrap text-foreground">{formatPeriodOfPay(job.salary.period)}</span>
        </p>
        <p className="mt-1.5 flex items-start gap-1.5 text-sm">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {formatPlace(job.city, job.country)}, {WORK_MODE_LABELS[job.workMode].toLowerCase()}
        </p>
      </Link>
    </motion.li>
  );
}
