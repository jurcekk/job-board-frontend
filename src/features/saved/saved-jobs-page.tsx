"use client";

import { Bookmark } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Button } from "@/components/ui/button";
import { JobCard } from "@/features/jobs/job-card";
import { useSavedJobs } from "@/features/me/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { today } from "@/lib/dates";
import { plural } from "@/lib/format";

export function SavedJobsPage() {
  const saved = useSavedJobs();
  usePageTitle("Saved jobs");

  const header = (
    <PageHeader title="Saved jobs">
      {saved.data?.length ? `${plural(saved.data.length, "job")} you want to look at again.` : "Jobs you want to look at again."}
    </PageHeader>
  );
  if (saved.error) return <Page>{header}<ProblemNote error={saved.error} onRetry={() => void saved.refetch()} /></Page>;
  if (!saved.data) return <PageLoading label="Loading your saved jobs" />;

  if (saved.data.length === 0) {
    return (
      <Page>
        {header}
        <EmptyState
          icon={Bookmark}
          title="Nothing saved yet"
          action={
            <Button asChild size="lg">
              <Link href="/jobs">Find jobs</Link>
            </Button>
          }
        >
          Press Save on any job and it waits for you here, as long as it&apos;s open.
        </EmptyState>
      </Page>
    );
  }

  const day = today();
  const rows = [...saved.data].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  const open = rows.filter(({ job }) => job.expirationDate >= day);
  const closed = rows.filter(({ job }) => job.expirationDate < day);
  return (
    <Page>
      {header}
      <JobList rows={open} />
      {closed.length > 0 && (
        <section aria-labelledby="closed-saved" className="mt-10">
          <h2 id="closed-saved" className="mb-4 text-2xl font-bold">
            No longer taking applications
          </h2>
          <JobList rows={closed} />
        </section>
      )}
    </Page>
  );
}

function JobList({ rows }: { rows: { job: Parameters<typeof JobCard>[0]["job"] }[] }) {
  return (
    <ul className="grid gap-4">
      <AnimatePresence initial={false}>
        {rows.map(({ job }) => (
          <motion.li key={job.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.97 }}>
            <JobCard job={job} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="page-x max-w-4xl py-8 lg:py-12">{children}</div>;
}
