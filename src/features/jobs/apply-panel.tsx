"use client";

import { CircleCheck, Link2, Send } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SaveButton } from "@/features/jobs/save-button";
import { useApplicationFor } from "@/features/me/queries";
import type { Job } from "@/lib/api/schemas";
import { formatDay, marketDay, today } from "@/lib/dates";
import { APPLICATION_STATUS_LABELS } from "@/lib/labels";
import { loginHref } from "@/lib/paths";
import { useVisitor } from "@/stores/session";

/** What this visitor can do with this job: apply, see their application, or manage it as its company. */
export function ApplyPanel({ job }: { job: Job }) {
  const visitor = useVisitor();
  const application = useApplicationFor(job.id);
  const open = job.status === "PUBLISHED" && job.expirationDate >= today();
  const applyHref = `/jobs/${job.id}/apply`;

  if (visitor.status === "loading") return <Skeleton className="h-14 rounded-xl" />;

  if (visitor.role === "COMPANY") {
    if (visitor.accountId === job.company.id) {
      return (
        <Notice title="This is one of your jobs">
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href={`/hiring/jobs/${job.id}/applicants`}>See who applied</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/hiring/jobs/${job.id}/edit`}>Change it</Link>
            </Button>
          </div>
        </Notice>
      );
    }
    return <Notice>You&apos;re logged in as a company. To apply, log in with a job seeker account.</Notice>;
  }

  if (!open) {
    return <Notice tone="warning" title="This job isn't taking applications any more" />;
  }

  // On phones the main action takes the whole width, the other two share the row below.
  const actions = (primary: React.ReactNode) => (
    <div className="flex flex-wrap gap-3 max-sm:*:flex-1 max-sm:*:px-4 max-sm:[&>:first-child]:basis-full">
      {primary}
      <SaveButton job={job} size="lg" />
      <CopyLink />
    </div>
  );

  if (visitor.status === "guest") {
    return (
      <div className="grid gap-3">
        {actions(
          <Button size="lg" variant="marigold" asChild>
            <Link href={loginHref(applyHref)}>
              <Send aria-hidden="true" />
              Log in to apply
            </Link>
          </Button>,
        )}
        <p className="text-muted-foreground">
          New here?{" "}
          <Link href="/register" className="font-semibold text-primary underline underline-offset-4">
            Create a free account
          </Link>{" "}
          in a minute.
        </p>
      </div>
    );
  }

  if (application && application.status !== "WITHDRAWN") {
    return (
      <Notice tone="success" title={`You applied on ${formatDay(marketDay(application.appliedAt))}`}>
        <p>
          <CircleCheck className="mr-1.5 inline size-5 align-text-bottom text-success" aria-hidden="true" />
          {APPLICATION_STATUS_LABELS[application.status]}
        </p>
        <Link href="/me/applications" className="font-semibold text-primary underline underline-offset-4">
          See your applications
        </Link>
      </Notice>
    );
  }

  return (
    <div className="grid gap-3">
      {application?.status === "WITHDRAWN" && <Notice>You withdrew your application. You can send it again.</Notice>}
      {actions(
        <Button size="lg" variant="marigold" asChild>
          <Link href={applyHref}>
            <Send aria-hidden="true" />
            {application ? "Apply again" : "Apply"}
          </Link>
        </Button>,
      )}
      <p className="text-muted-foreground">Three short steps. You check everything before it&apos;s sent.</p>
    </div>
  );
}

function CopyLink() {
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href.replace(/\?.*$/, ""));
      toast.success("Link copied. You can paste it in a message.");
    } catch {
      toast.error("Copying didn't work. You can copy the address from the address bar.");
    }
  }
  return (
    <Button variant="outline" size="lg" onClick={copy}>
      <Link2 aria-hidden="true" />
      Copy link
    </Button>
  );
}
