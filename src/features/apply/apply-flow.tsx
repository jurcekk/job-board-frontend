"use client";

import { ArrowLeft, ArrowRight, CircleCheck, FileText, Send } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CompanyMark } from "@/components/shared/company-mark";
import { Notice } from "@/components/shared/notice";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Steps } from "@/components/shared/steps";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { JobGone } from "@/features/jobs/job-page";
import { useJob } from "@/features/jobs/queries";
import { useApply, useApplicationFor, useMyApplications, useMyProfile } from "@/features/me/queries";
import { CurrentCv, CvUpload } from "@/features/profile/cv";
import { usePageTitle } from "@/hooks/use-page-title";
import { errorMessage, hasStatus } from "@/lib/api/errors";
import type { Job, UserProfile } from "@/lib/api/schemas";
import { formatDay, marketDay, today } from "@/lib/dates";
import { formatPeriodOfPay, formatPlace, formatSalaryRange } from "@/lib/format";
import { cn } from "@/lib/utils";

const STEPS = ["Your CV", "A few words", "Check and send"];
const LETTER_MAX = 5000;
const letterKey = (jobId: number) => `jobboard-letter-${jobId}`;

/** Three short steps. The step is in the address, so the browser's Back button goes one step back. */
export function ApplyFlow({ id }: { id: number }) {
  const job = useJob(id);
  const profile = useMyProfile();
  const applications = useMyApplications();
  const existing = useApplicationFor(id);
  const [sent, setSent] = useState<Job | null>(null);
  usePageTitle(job.data && `Apply: ${job.data.title}`);

  if (sent) return <Sent job={sent} />;
  const problem = job.error ?? profile.error ?? applications.error;
  if (hasStatus(job.error, 404) || !Number.isInteger(id)) return <Frame><JobGone /></Frame>;
  if (problem) return <Frame><ProblemNote error={problem} onRetry={() => void Promise.all([job.refetch(), profile.refetch(), applications.refetch()])} /></Frame>;
  if (!job.data || !profile.data || !applications.data) return <PageLoading label="Getting your application ready" />;

  const open = job.data.status === "PUBLISHED" && job.data.expirationDate >= today();
  return (
    <Frame job={job.data}>
      {existing && existing.status !== "WITHDRAWN" ? (
        <Notice tone="success" title={`You applied on ${formatDay(marketDay(existing.appliedAt))}`}>
          <Link href="/me/applications" className="font-semibold text-primary underline underline-offset-4">
            See your applications
          </Link>
        </Notice>
      ) : !open ? (
        <Notice tone="warning" title="This job isn't taking applications any more">
          <Link href="/jobs" className="font-semibold text-primary underline underline-offset-4">
            Find other jobs
          </Link>
        </Notice>
      ) : (
        <Form job={job.data} profile={profile.data} onSent={() => setSent(job.data)} />
      )}
    </Frame>
  );
}

function Frame({ job, children }: { job?: Job; children: React.ReactNode }) {
  return (
    <div className="page-x max-w-3xl py-8 lg:py-12">
      {job && (
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Apply for this job</h1>
          <div className="mt-4 flex items-center gap-3 rounded-2xl border bg-card p-4">
            <CompanyMark company={job.company} />
            <div className="min-w-0">
              <p className="text-lg font-bold">{job.title}</p>
              <p className="text-muted-foreground">
                {job.company.name}, {formatPlace(job.city, job.country)}
              </p>
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

function Form({ job, profile, onSent }: { job: Job; profile: UserProfile; onSent: () => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const asked = Number(params.get("step") ?? 0);
  // Nobody gets past the CV step without a CV, even from an address typed by hand.
  const step = profile.cv ? Math.min(Math.max(asked, 0), STEPS.length - 1) : 0;
  const wrongAddress = step !== asked;
  useEffect(() => {
    if (wrongAddress) router.replace(`/jobs/${job.id}/apply`);
  }, [wrongAddress, router, job.id]);
  const [letter, setLetter] = useState(() => (typeof window === "undefined" ? "" : sessionStorage.getItem(letterKey(job.id)) ?? ""));
  const apply = useApply();

  // A refresh or a look at the job doesn't lose a half-written letter.
  useEffect(() => {
    if (letter) sessionStorage.setItem(letterKey(job.id), letter);
    else sessionStorage.removeItem(letterKey(job.id));
  }, [job.id, letter]);

  const go = (next: number) => router.push(next ? `/jobs/${job.id}/apply?step=${next}` : `/jobs/${job.id}/apply`);

  function send() {
    apply.mutate(
      { jobId: job.id, coverLetter: letter.trim() || null },
      {
        onSuccess: () => {
          sessionStorage.removeItem(letterKey(job.id));
          onSent();
        },
      },
    );
  }

  return (
    <div className="grid gap-8">
      <Steps steps={STEPS} current={step} label="Steps of your application" />

      <motion.section
        key={step}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25 }}
        aria-labelledby="step-title"
        className="rounded-3xl border bg-card p-5 sm:p-7"
      >
        <h2 id="step-title" className="text-2xl font-bold">
          {STEPS[step]}
        </h2>

        {step === 0 && (
          <div className="mt-4 grid gap-4">
            {profile.cv ? (
              <>
                <p>We&apos;ll send this CV with your application:</p>
                <CurrentCv cv={profile.cv} />
                <details className="group">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-primary underline underline-offset-4">
                    Send a different CV
                  </summary>
                  <p className="mt-2 mb-3 text-muted-foreground">The new file also replaces the CV on your profile.</p>
                  <CvUpload label="Choose another PDF" />
                </details>
              </>
            ) : (
              <>
                <p>Companies need a CV to get to know you. Upload it once and it&apos;s ready for every job.</p>
                <CvUpload />
              </>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="mt-4 grid gap-3">
            <p className="text-muted-foreground">
              Why this job, and what would you bring? A few sentences are enough. You can also leave this empty.
            </p>
            <Label htmlFor="letter">Your letter (optional)</Label>
            <Textarea
              id="letter"
              value={letter}
              onChange={(event) => setLetter(event.target.value.slice(0, LETTER_MAX))}
              rows={9}
              aria-describedby="letter-count"
            />
            <p id="letter-count" className="text-sm text-muted-foreground">
              {letter.length.toLocaleString("en-IE")} of {LETTER_MAX.toLocaleString("en-IE")} characters
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="mt-4 grid gap-5">
            <p>
              When you send it, <strong>{job.company.name}</strong> sees your name, email, phone number and CV.
            </p>
            <dl className="grid gap-4 rounded-2xl bg-background p-4">
              <Row term="Job">
                {job.title}, {formatSalaryRange(job.salary)} {formatPeriodOfPay(job.salary.period)}
              </Row>
              <Row term="You">
                {profile.firstName} {profile.lastName}
                <span className="block text-muted-foreground wrap-anywhere">
                  {profile.email}
                  {profile.phone && `, ${profile.phone}`}
                </span>
              </Row>
              <Row term="CV">
                <span className="inline-flex items-center gap-1.5 wrap-anywhere">
                  <FileText className="size-5 shrink-0" aria-hidden="true" />
                  {profile.cv?.filename}
                </span>
              </Row>
              <Row term="Letter">
                {letter.trim() ? <span className="line-clamp-4 whitespace-pre-line">{letter.trim()}</span> : <span className="text-muted-foreground">No letter</span>}
              </Row>
            </dl>
            {apply.error && (
              <Notice tone="danger" role="alert">
                {errorMessage(apply.error)}
              </Notice>
            )}
          </div>
        )}
      </motion.section>

      <div className="flex flex-wrap-reverse justify-between gap-3">
        {step > 0 ? (
          <Button variant="outline" size="lg" onClick={() => go(step - 1)}>
            <ArrowLeft aria-hidden="true" />
            Back
          </Button>
        ) : (
          <Button variant="ghost" size="lg" asChild>
            <Link href={`/jobs/${job.id}`}>Cancel</Link>
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button size="lg" onClick={() => go(step + 1)} disabled={!profile.cv}>
            {step === 1 && !letter.trim() ? "Skip" : "Next"}
            <ArrowRight aria-hidden="true" />
          </Button>
        ) : (
          <Button size="lg" variant="marigold" onClick={send} disabled={apply.isPending}>
            <Send aria-hidden="true" />
            {apply.isPending ? "Sending…" : "Send my application"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[7rem_1fr] sm:gap-4">
      <dt className="font-semibold text-muted-foreground">{term}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

const BURST = Array.from({ length: 10 }, (_, index) => {
  const angle = (index / 10) * Math.PI * 2;
  return { x: Math.cos(angle) * 90, y: Math.sin(angle) * 90, color: index % 2 ? "bg-marigold" : "bg-primary" };
});

/** A small celebration, then what happens next. */
function Sent({ job }: { job: Job }) {
  // Screen readers and keyboards land on the news, not on a button that's gone.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="page-x flex max-w-2xl flex-col items-center py-14 text-center">
      <div className="relative flex size-28 items-center justify-center" aria-hidden="true">
        {BURST.map(({ x, y, color }, index) => (
          <motion.span
            key={index}
            className={cn("absolute size-3 rounded-full", color)}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x, y, opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.9, delay: 0.15, ease: "easeOut" }}
          />
        ))}
        <motion.span
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 13 }}
          className="flex size-28 items-center justify-center rounded-full bg-success-soft text-success"
        >
          <CircleCheck className="size-16" />
        </motion.span>
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-8 text-3xl font-extrabold tracking-tight outline-none sm:text-4xl">
        Your application is on its way
      </h1>
      <p className="mt-4 text-lg">
        {job.company.name} now has your application for <strong>{job.title}</strong>. You&apos;ll see on your applications page
        when they open it, and what they decide.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" asChild>
          <Link href="/me/applications">See your applications</Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/jobs">Find more jobs</Link>
        </Button>
      </div>
    </div>
  );
}
