"use client";

import { ArrowRight, Bookmark, CircleCheck, Circle, Mail, Send } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Button } from "@/components/ui/button";
import { JobCard } from "@/features/jobs/job-card";
import { useJobSearch } from "@/features/jobs/queries";
import { searchHref } from "@/features/jobs/search-params";
import { useMyApplications, useMyInvitations, useMyProfile, useSavedJobs } from "@/features/me/queries";
import { profileSteps } from "@/features/profile/completeness";
import { usePageTitle } from "@/hooks/use-page-title";
import { plural } from "@/lib/format";
import { APPLICATION_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

export function SeekerHome() {
  const profile = useMyProfile();
  const applications = useMyApplications();
  const invitations = useMyInvitations();
  const saved = useSavedJobs();
  usePageTitle("Home");

  if (profile.error) return <div className="page-x py-10"><ProblemNote error={profile.error} onRetry={() => void profile.refetch()} /></div>;
  if (!profile.data) return <PageLoading label="Loading your page" />;

  const steps = profileSteps(profile.data);
  const done = steps.filter((step) => step.done).length;
  const waiting = applications.data?.filter((row) => row.status === "APPLIED" || row.status === "REVIEWED").length;
  const fresh = invitations.data?.filter((row) => row.status === "PENDING").length;
  const latest = [...(applications.data ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);

  return (
    <div className="page-x py-8 lg:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Hello, {profile.data.firstName}</h1>
      <p className="mt-2 text-lg text-muted-foreground">Here&apos;s where things stand.</p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        <Tile href="/me/applications" icon={Send} title="Applications" value={waiting} text={(count) => `${plural(count, "application")} waiting for an answer`} />
        <Tile href="/me/invitations" icon={Mail} title="Invitations" value={fresh} text={(count) => (count === 1 ? "1 new invitation" : `${count} new invitations`)} highlight={Boolean(fresh)} />
        <Tile href="/me/saved" icon={Bookmark} title="Saved jobs" value={saved.data?.length} text={(count) => `${plural(count, "job")} saved`} />
      </ul>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="next-steps" className="rounded-3xl border bg-card p-5 sm:p-7">
          <h2 id="next-steps" className="text-2xl font-bold">
            {done === steps.length ? "Your profile is ready" : "Get your profile ready"}
          </h2>
          <p className="mt-1 text-muted-foreground">
            {done} of {steps.length} done
          </p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${(done / steps.length) * 100}%` }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            />
          </div>
          <ul className="mt-5 grid gap-1">
            {steps.map((step) => (
              <li key={step.key}>
                {step.done ? (
                  <p className="flex min-h-11 items-center gap-3 text-muted-foreground">
                    <CircleCheck className="size-6 shrink-0 text-success" aria-hidden="true" />
                    <span>
                      {step.label} <span className="sr-only">(done)</span>
                    </span>
                  </p>
                ) : (
                  <Link href={step.href} className="group flex min-h-11 items-center gap-3 rounded-xl py-1.5 hover:bg-muted">
                    <Circle className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="flex-1">
                      <span className="font-semibold group-hover:underline">{step.label}</span>
                      <span className="block text-sm text-muted-foreground">{step.why}</span>
                    </span>
                    <ArrowRight className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="latest" className="rounded-3xl border bg-card p-5 sm:p-7">
          <h2 id="latest" className="text-2xl font-bold">
            Latest news on your applications
          </h2>
          {latest.length === 0 ? (
            <p className="mt-3 text-muted-foreground">Nothing yet. When you apply to a job, you can follow it here.</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {latest.map((row) => (
                <li key={row.id} className="rounded-2xl bg-background p-4">
                  <p className="font-bold">{row.job.title ?? "A job that was removed"}</p>
                  <p className="text-sm text-muted-foreground">{row.job.company.name}</p>
                  <p className="mt-1 font-semibold">{APPLICATION_STATUS_LABELS[row.status]}</p>
                </li>
              ))}
            </ul>
          )}
          <Button asChild variant="outline" className="mt-5">
            <Link href="/me/applications">See all your applications</Link>
          </Button>
        </section>
      </div>

      <Suggestions skill={profile.data.skills[0]} />
    </div>
  );
}

function Tile({
  href,
  icon: Icon,
  title,
  value,
  text,
  highlight,
}: {
  href: string;
  icon: typeof Send;
  title: string;
  value: number | undefined;
  text: (count: number) => string;
  highlight?: boolean;
}) {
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
          <span className="block text-muted-foreground">{value === undefined ? "Loading…" : text(value)}</span>
        </span>
      </Link>
    </li>
  );
}

/** A few new jobs that ask for the first skill on the profile. */
function Suggestions({ skill }: { skill: string | undefined }) {
  const search = { skills: skill ? [skill] : undefined, size: 3, page: 0 };
  const jobs = useJobSearch(search);
  const rows = jobs.data?.content ?? [];
  if (!jobs.data || rows.length === 0) return null;
  return (
    <section aria-labelledby="suggestions" className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 id="suggestions" className="text-2xl font-bold">
          {skill ? `New jobs that ask for ${skill}` : "New jobs"}
        </h2>
        <Link href={searchHref({ skills: search.skills })} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline underline-offset-4">
          See all of them
          <ArrowRight className="size-5" aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid gap-4">
        {rows.map((job) => (
          <li key={job.id}>
            <JobCard job={job} headingLevel="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}
