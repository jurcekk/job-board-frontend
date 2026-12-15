"use client";

import { Mail, Send } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { CompanyMark } from "@/components/shared/company-mark";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDeclineInvitation, useMyInvitations, useMyProfile } from "@/features/me/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { errorMessage } from "@/lib/api/errors";
import type { MyInvitation } from "@/lib/api/schemas";
import { timeAgo } from "@/lib/dates";
import { INVITATION_STATUS_LABELS } from "@/lib/labels";

export function MyInvitationsPage() {
  const invitations = useMyInvitations();
  const profile = useMyProfile();
  usePageTitle("Invitations");

  const header = (
    <PageHeader title="Invitations">
      Companies that found your profile and would like you to apply. They don&apos;t know your name until you do.
    </PageHeader>
  );
  if (invitations.error) return <Page>{header}<ProblemNote error={invitations.error} onRetry={() => void invitations.refetch()} /></Page>;
  if (!invitations.data) return <PageLoading label="Loading your invitations" />;

  const hidden = profile.data && !profile.data.profilePublic;
  const rows = [...invitations.data].sort(
    (a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING") || b.createdAt.localeCompare(a.createdAt),
  );
  return (
    <Page>
      {header}
      {hidden && (
        <Notice tone="warning" title="Companies can't find you right now" className="mb-6">
          So you won&apos;t get new invitations.{" "}
          <Link href="/me/profile#visibility" className="font-semibold text-primary underline underline-offset-4">
            Change this on your profile
          </Link>
        </Notice>
      )}
      {rows.length === 0 ? (
        <EmptyState icon={Mail} title="No invitations yet">
          When a company invites you to apply for a job, it shows up here and you get an email.
        </EmptyState>
      ) : (
        <ul className="grid gap-4">
          {rows.map((invitation) => (
            <li key={invitation.id}>
              <InvitationCard invitation={invitation} />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="page-x max-w-4xl py-8 lg:py-12">{children}</div>;
}

function InvitationCard({ invitation }: { invitation: MyInvitation }) {
  const { job, status } = invitation;
  const decline = useDeclineInvitation();
  const title = job.title ?? "A job that was removed";
  const open = job.id !== null && !job.removed;

  return (
    <article
      aria-labelledby={`invitation-${invitation.id}`}
      className={status === "PENDING" ? "rounded-3xl border-2 border-primary/50 bg-card p-5 sm:p-6" : "rounded-3xl border bg-card p-5 sm:p-6"}
    >
      <div className="flex flex-wrap items-start gap-4">
        <CompanyMark company={job.company} />
        <div className="min-w-0 flex-1 basis-52">
          <p className="text-muted-foreground">
            <Link href={`/companies/${job.company.id}`} className="font-semibold text-foreground hover:underline">
              {job.company.name}
            </Link>{" "}
            invites you to apply for
          </p>
          <h2 id={`invitation-${invitation.id}`} className="text-xl font-bold">
            {open ? (
              <Link href={`/jobs/${job.id}`} className="hover:underline hover:underline-offset-4">
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
          <p className="text-sm text-muted-foreground">Received {timeAgo(invitation.createdAt)}</p>
        </div>
        <Badge variant={status === "PENDING" ? "marigold" : status === "APPLIED" ? "success" : "outline"}>
          {status === "PENDING" ? "New" : INVITATION_STATUS_LABELS[status]}
        </Badge>
      </div>

      {invitation.message && (
        <blockquote className="mt-4 rounded-2xl border-l-4 border-primary bg-background p-4 whitespace-pre-line">
          {invitation.message}
        </blockquote>
      )}

      {status === "PENDING" && open && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild variant="marigold">
            <Link href={`/jobs/${job.id}/apply`}>
              <Send aria-hidden="true" />
              Apply
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/jobs/${job.id}`}>See the job</Link>
          </Button>
          <ConfirmButton
            variant="ghost"
            aria-label={`Say no to the invitation for ${title}`}
            title="Say no to this invitation?"
            description={`${job.company.name} sees that you said no, but not why. You can still apply to the job later while it's open.`}
            confirm="Yes, say no"
            cancel="Go back"
            destructive={false}
            busyLabel="Sending…"
            onConfirm={() =>
              decline.mutateAsync(invitation.id).then(
                () => toast.success("You said no to the invitation."),
                (error) => {
                  toast.error(errorMessage(error));
                  throw error;
                },
              )
            }
          >
            Say no
          </ConfirmButton>
        </div>
      )}
      {status === "PENDING" && !open && <p className="mt-4 text-muted-foreground">The company removed this job.</p>}
    </article>
  );
}
