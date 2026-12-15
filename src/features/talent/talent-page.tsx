"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { EyeOff, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { toast } from "sonner";
import { BackLink } from "@/components/shared/back-link";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { isLive, useMyJobs, useSentInvitations } from "@/features/company/queries";
import { useInvite, useTalent } from "@/features/talent/queries";
import { TalentProfileView } from "@/features/talent/talent-profile-view";
import { usePageTitle } from "@/hooks/use-page-title";
import { hasStatus } from "@/lib/api/errors";
import { inviteRequest, type InviteRequest } from "@/lib/api/requests";
import type { TalentProfile } from "@/lib/api/schemas";
import { timeAgo } from "@/lib/dates";
import { showServerErrors } from "@/lib/forms";
import { INVITATION_STATUS_LABELS } from "@/lib/labels";

export function TalentPage({ publicId }: { publicId: string }) {
  const talent = useTalent(publicId);
  usePageTitle(talent.data?.headline ?? "Profile");

  if (hasStatus(talent.error, 404)) {
    return (
      <Page>
        <BackLink fallback="/hiring/talent">Back to the search</BackLink>
        <Notice tone="info" title="This profile can't be seen any more" className="mt-6">
          The person may have hidden it, or deleted their account.
        </Notice>
      </Page>
    );
  }
  if (talent.error) return <Page><ProblemNote error={talent.error} onRetry={() => void talent.refetch()} /></Page>;
  if (!talent.data) return <PageLoading label="Loading the profile" />;

  return (
    <Page>
      <BackLink fallback="/hiring/talent">Back to the search</BackLink>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <article aria-label="Profile" className="grid content-start gap-6">
          <h1 className="sr-only">{talent.data.headline ?? "Job seeker"}</h1>
          <p className="flex items-start gap-2 text-muted-foreground">
            <EyeOff className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            Name and contact details stay private until this person applies to one of your jobs.
          </p>
          <div className="rounded-3xl border bg-card p-5 sm:p-7">
            <TalentProfileView profile={talent.data} />
          </div>
        </article>
        <Invite talent={talent.data} />
      </div>
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="page-x py-8 lg:py-12">{children}</div>;
}

function Invite({ talent }: { talent: TalentProfile }) {
  const jobs = useMyJobs();
  const sent = useSentInvitations();
  const invite = useInvite(talent.publicId);
  const form = useForm<z.input<typeof inviteRequest>, unknown, InviteRequest>({
    resolver: zodResolver(inviteRequest),
    defaultValues: { jobId: undefined as unknown as number, message: "" },
  });
  const [problem, setProblem] = useState<string | null>(null);
  const { errors } = form.formState;

  const earlier = (sent.data ?? []).filter((row) => row.candidatePublicId === talent.publicId);
  const invitedTo = new Set(earlier.map((row) => row.jobId));
  const open = (jobs.data ?? []).filter((job) => isLive(job));
  const available = open.filter((job) => !invitedTo.has(job.id));

  return (
    <aside aria-labelledby="invite-title" className="grid content-start gap-5 self-start rounded-3xl border-2 border-primary/40 bg-card p-5 sm:p-6 lg:sticky lg:top-24">
      <div>
        <h2 id="invite-title" className="text-2xl font-bold">
          Invite to apply
        </h2>
        <p className="mt-1 text-muted-foreground">They get an email and can apply with their CV in a few clicks.</p>
      </div>

      {earlier.length > 0 && (
        <div>
          <h3 className="font-semibold">Already invited</h3>
          <ul className="mt-2 grid gap-1 text-sm">
            {earlier.map((row) => (
              <li key={row.id}>
                {row.jobTitle}: <strong>{INVITATION_STATUS_LABELS[row.status].toLowerCase()}</strong> (sent {timeAgo(row.createdAt)})
              </li>
            ))}
          </ul>
        </div>
      )}

      {jobs.data && open.length === 0 ? (
        <Notice tone="warning" title="You have no open jobs">
          People can only be invited to a published job.{" "}
          <Link href="/hiring/jobs" className="font-semibold text-primary underline underline-offset-4">
            Go to your jobs
          </Link>
        </Notice>
      ) : jobs.data && available.length === 0 ? (
        <p className="text-muted-foreground">You&apos;ve invited this person to all your open jobs.</p>
      ) : (
        <form
          noValidate
          className="grid gap-5"
          onSubmit={form.handleSubmit((body) => {
            setProblem(null);
            invite.mutate(body, {
              onSuccess: () => {
                form.reset({ jobId: undefined as unknown as number, message: "" });
                toast.success("The invitation is sent.");
              },
              onError: (error) => setProblem(showServerErrors(error, form.setError, ["jobId", "message"])),
            });
          })}
        >
          {problem && (
            <Notice tone="danger" role="alert">
              {problem}
            </Notice>
          )}
          <Field label="Which job" error={errors.jobId?.message}>
            {(control) => (
              <NativeSelect {...control} {...form.register("jobId", { setValueAs: (value) => (value === "" || value === undefined ? undefined : Number(value)) })}>
                <NativeSelectOption value="">Choose one of your open jobs</NativeSelectOption>
                {available.map((job) => (
                  <NativeSelectOption key={job.id} value={job.id}>
                    {job.title}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="A personal message" optional hint="Why you thought of them. Up to 1,000 characters." error={errors.message?.message}>
            {(control) => <Textarea {...control} {...form.register("message")} rows={5} maxLength={1000} />}
          </Field>
          <Button type="submit" variant="marigold" size="lg" disabled={invite.isPending}>
            <Send aria-hidden="true" />
            {invite.isPending ? "Sending…" : "Send the invitation"}
          </Button>
          <p className="text-sm text-muted-foreground">You can send up to 20 invitations a day.</p>
        </form>
      )}
    </aside>
  );
}
