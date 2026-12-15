"use client";

import { ArrowRight, Mail, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Segmented } from "@/components/shared/segmented";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSentInvitations } from "@/features/company/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import type { InvitationStatus, SentInvitation } from "@/lib/api/schemas";
import { timeAgo } from "@/lib/dates";
import { INVITATION_STATUS_LABELS } from "@/lib/labels";

type Show = "all" | InvitationStatus;
const BADGES: Record<InvitationStatus, "marigold" | "success" | "outline"> = { PENDING: "marigold", APPLIED: "success", DECLINED: "outline" };

export function SentInvitationsPage() {
  const invitations = useSentInvitations();
  const [show, setShow] = useState<Show>("all");
  usePageTitle("Invitations");

  const findPeople = (
    <Button asChild variant="outline">
      <Link href="/hiring/talent">
        <Users aria-hidden="true" />
        Find people
      </Link>
    </Button>
  );
  const header = (
    <PageHeader title="Invitations you sent" action={findPeople}>
      People you invited to apply, and what they answered.
    </PageHeader>
  );
  if (invitations.error) return <Page>{header}<ProblemNote error={invitations.error} onRetry={() => void invitations.refetch()} /></Page>;
  if (!invitations.data) return <PageLoading label="Loading your invitations" />;

  const rows = invitations.data;
  if (rows.length === 0) {
    return (
      <Page>
        {header}
        <EmptyState icon={Mail} title="No invitations yet" action={findPeople}>
          Find people whose skills fit one of your open jobs, and invite them to apply.
        </EmptyState>
      </Page>
    );
  }
  const count = (status: Show) => rows.filter((row) => status === "all" || row.status === status).length;
  const shown = rows.filter((row) => show === "all" || row.status === show);
  return (
    <Page>
      {header}
      <div className="mb-6">
        <Segmented
          label="Which invitations to show"
          value={show}
          onChange={setShow}
          options={[
            { value: "all", label: `All (${count("all")})` },
            { value: "PENDING", label: `Waiting (${count("PENDING")})` },
            { value: "APPLIED", label: `Applied (${count("APPLIED")})` },
            { value: "DECLINED", label: `Declined (${count("DECLINED")})` },
          ]}
        />
      </div>
      {shown.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed p-6 text-center text-muted-foreground">No invitations here.</p>
      ) : (
        <ul className="grid gap-4">
          {shown.map((row) => (
            <li key={row.id}>
              <InvitationRow row={row} />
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

function InvitationRow({ row }: { row: SentInvitation }) {
  return (
    <article aria-labelledby={`sent-${row.id}`} className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted-foreground">Invited to apply for</p>
          <h2 id={`sent-${row.id}`} className="text-xl font-bold">
            {row.jobTitle}
          </h2>
          <p className="text-sm text-muted-foreground">
            Sent {timeAgo(row.createdAt)}
            {row.respondedAt && `, answered ${timeAgo(row.respondedAt)}`}
          </p>
        </div>
        <Badge variant={BADGES[row.status]}>{INVITATION_STATUS_LABELS[row.status]}</Badge>
      </div>
      {row.message && <blockquote className="mt-4 line-clamp-3 rounded-2xl border-l-4 border-primary bg-background p-4 whitespace-pre-line">{row.message}</blockquote>}
      <div className="mt-4 flex flex-wrap gap-3">
        {row.applicationId !== null ? (
          // Not prefetched: opening an application tells the applicant it was seen.
          <Button asChild size="sm">
            <Link href={`/hiring/applications/${row.applicationId}`} prefetch={false}>
              See their application
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button asChild variant="outline" size="sm">
            <Link href={`/hiring/talent/${row.candidatePublicId}`} aria-label={`See the profile of the person invited to ${row.jobTitle}`}>
              See the profile
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}
