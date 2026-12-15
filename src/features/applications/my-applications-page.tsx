"use client";

import { FileText, PartyPopper, Send, Undo2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { CompanyMark } from "@/components/shared/company-mark";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Segmented } from "@/components/shared/segmented";
import { StatusLine } from "@/components/shared/status-line";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMyApplications, useWithdraw } from "@/features/me/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { errorMessage } from "@/lib/api/errors";
import type { MyApplication } from "@/lib/api/schemas";
import { formatDay, marketDay, timeAgo } from "@/lib/dates";
import { APPLICATION_STATUS_LABELS } from "@/lib/labels";

type Show = "all" | "waiting" | "finished";
const isWaiting = (application: MyApplication) => application.status === "APPLIED" || application.status === "REVIEWED";

export function MyApplicationsPage() {
  const applications = useMyApplications();
  const [show, setShow] = useState<Show>("all");
  usePageTitle("Applications");

  const header = (
    <PageHeader title="Your applications">
      Where each application is. Companies decide in their own time; you&apos;ll see it here as soon as they do.
    </PageHeader>
  );
  if (applications.error) return <Page>{header}<ProblemNote error={applications.error} onRetry={() => void applications.refetch()} /></Page>;
  if (!applications.data) return <PageLoading label="Loading your applications" />;

  const all = [...applications.data].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (all.length === 0) {
    return (
      <Page>
        {header}
        <EmptyState
          icon={Send}
          title="You haven't applied to any jobs yet"
          action={
            <Button asChild size="lg">
              <Link href="/jobs">Find jobs</Link>
            </Button>
          }
        >
          When you find a job you like, press Apply. It takes three short steps.
        </EmptyState>
      </Page>
    );
  }

  const waiting = all.filter(isWaiting);
  const shown = show === "all" ? all : show === "waiting" ? waiting : all.filter((row) => !isWaiting(row));
  return (
    <Page>
      {header}
      <div className="mb-6">
        <Segmented
          label="Which applications to show"
          value={show}
          onChange={setShow}
          options={[
            { value: "all", label: `All (${all.length})` },
            { value: "waiting", label: `Waiting (${waiting.length})` },
            { value: "finished", label: `Finished (${all.length - waiting.length})` },
          ]}
        />
      </div>
      {shown.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed p-6 text-center text-muted-foreground">
          {show === "waiting" ? "No applications are waiting for an answer." : "None of your applications is finished yet."}
        </p>
      ) : (
        <ul className="grid gap-4">
          <AnimatePresence initial={false}>
            {shown.map((application, index) => (
              <motion.li
                key={application.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(index, 6) * 0.04 } }}
                exit={{ opacity: 0 }}
              >
                <ApplicationCard application={application} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="page-x max-w-4xl py-8 lg:py-12">{children}</div>;
}

const STEPS_DONE: Record<MyApplication["status"], number> = { APPLIED: 1, REVIEWED: 2, ACCEPTED: 3, REJECTED: 3, WITHDRAWN: 0 };

function ApplicationCard({ application }: { application: MyApplication }) {
  const { job, status } = application;
  const withdraw = useWithdraw();
  const title = job.title ?? "A job that was removed";
  const canOpen = job.id !== null && !job.removed;

  return (
    <article aria-labelledby={`application-${application.id}`} className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start gap-4">
        <CompanyMark company={job.company} />
        <div className="min-w-0 flex-1 basis-52">
          <h2 id={`application-${application.id}`} className="text-xl font-bold">
            {canOpen ? (
              <Link href={`/jobs/${job.id}`} className="hover:underline hover:underline-offset-4">
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
          <p>{job.company.name}</p>
          <p className="text-sm text-muted-foreground">
            Sent on {formatDay(marketDay(application.appliedAt))}
            {application.updatedAt !== application.appliedAt && `, last change ${timeAgo(application.updatedAt)}`}
          </p>
        </div>
        <Badge variant={status === "ACCEPTED" ? "success" : status === "REJECTED" || status === "WITHDRAWN" ? "outline" : "secondary"}>
          {APPLICATION_STATUS_LABELS[status]}
        </Badge>
      </div>

      {status !== "WITHDRAWN" && (
        <div className="mt-6">
          <StatusLine
            label={`How far your application for ${title} is`}
            steps={["Sent", "Seen by the company", status === "REJECTED" ? "Not selected" : status === "ACCEPTED" ? "Accepted" : "Their answer"]}
            done={STEPS_DONE[status]}
            ending={status === "REJECTED" ? "bad" : "good"}
          />
        </div>
      )}

      <div className="mt-5 grid gap-4">
        {job.removed && <Notice tone="info">The company removed this job, so this application is closed.</Notice>}
        {status === "ACCEPTED" && (
          <Notice tone="success" title="Good news!">
            <span className="inline-flex items-start gap-2">
              <PartyPopper className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              {job.company.name} would like to go further with you. They&apos;ll contact you by email or phone.
            </span>
          </Notice>
        )}
        {status === "REJECTED" && (
          <p className="text-muted-foreground">
            They chose someone else this time. That happens to everyone,{" "}
            <Link href="/jobs" className="font-semibold text-primary underline underline-offset-4">
              keep looking
            </Link>
            .
          </p>
        )}
        {status === "WITHDRAWN" && (
          <p className="text-muted-foreground">
            You withdrew this application. {canOpen && "While the job is open you can apply again."}
          </p>
        )}

        {application.coverLetter && (
          <details className="rounded-2xl bg-background p-4">
            <summary className="flex min-h-8 cursor-pointer items-center gap-2 font-semibold">
              <FileText className="size-5" aria-hidden="true" />
              Your letter
            </summary>
            <p className="mt-3 whitespace-pre-line">{application.coverLetter}</p>
          </details>
        )}

        <div className="flex flex-wrap gap-3">
          {isWaiting(application) && (
            <ConfirmButton
              aria-label={`Withdraw your application for ${title}`}
              title="Withdraw this application?"
              description={`${job.company.name} won't see it any more. While the job is open you can apply again.`}
              confirm="Yes, withdraw it"
              busyLabel="Withdrawing…"
              onConfirm={() =>
                withdraw.mutateAsync(application.id).then(
                  () => toast.success("Your application is withdrawn."),
                  (error) => {
                    toast.error(errorMessage(error));
                    throw error;
                  },
                )
              }
            >
              <Undo2 aria-hidden="true" />
              Withdraw
            </ConfirmButton>
          )}
          {status === "WITHDRAWN" && canOpen && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/jobs/${job.id}`}>See the job</Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
