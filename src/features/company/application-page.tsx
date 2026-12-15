"use client";

import { Check, Download, FileText, Mail, MapPin, Phone, X } from "lucide-react";
import { toast } from "sonner";
import { BackLink } from "@/components/shared/back-link";
import { Notice } from "@/components/shared/notice";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APPLICANT_BADGES } from "@/features/company/applicants-page";
import { useApplication, useDecide } from "@/features/company/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { api } from "@/lib/api/endpoints";
import { errorMessage, hasStatus } from "@/lib/api/errors";
import type { ApplicationDetails } from "@/lib/api/schemas";
import { formatDay, marketDay } from "@/lib/dates";
import { saveBlob } from "@/lib/download";
import { formatFileSize, formatPlace } from "@/lib/format";
import { APPLICANT_STATUS_LABELS } from "@/lib/labels";

export function ApplicationPage({ id }: { id: number }) {
  const application = useApplication(id);
  const name = application.data && `${application.data.applicant.firstName} ${application.data.applicant.lastName}`;
  usePageTitle(name && `Application from ${name}`);

  if (hasStatus(application.error, 404) || !Number.isInteger(id)) {
    return (
      <Page>
        <BackLink fallback="/hiring/jobs">Back to your jobs</BackLink>
        <Notice tone="info" title="This application isn't here" className="mt-6">
          The person may have withdrawn it, or the job was deleted.
        </Notice>
      </Page>
    );
  }
  if (application.error) return <Page><ProblemNote error={application.error} onRetry={() => void application.refetch()} /></Page>;
  if (!application.data) return <PageLoading label="Opening the application" />;
  return <Details application={application.data} />;
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="page-x max-w-3xl py-8 lg:py-12">{children}</div>;
}

function Details({ application }: { application: ApplicationDetails }) {
  const decide = useDecide(application.id);
  const { applicant, status } = application;
  const name = `${applicant.firstName} ${applicant.lastName}`;
  const place = formatPlace(applicant.city, applicant.country);

  async function download() {
    try {
      const { blob, filename } = await api.downloadApplicationCv(application.id);
      saveBlob(blob, filename);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  function choose(decision: "ACCEPTED" | "REJECTED") {
    decide.mutate(decision, {
      onSuccess: () =>
        toast.success(
          decision === "ACCEPTED"
            ? `${applicant.firstName} sees that you accepted. Contact them to agree on the next step.`
            : `${applicant.firstName} sees that they weren't selected.`,
        ),
      onError: (error) => toast.error(errorMessage(error)),
    });
  }

  return (
    <Page>
      <BackLink fallback={`/hiring/jobs/${application.jobId}/applicants`}>Back to the applicants</BackLink>
      <article aria-labelledby="applicant-name" className="mt-6 grid gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-muted-foreground">Application for {application.jobTitle}</p>
            <h1 id="applicant-name" className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {name}
            </h1>
            {applicant.headline && <p className="mt-1 text-lg">{applicant.headline}</p>}
          </div>
          <Badge variant={APPLICANT_BADGES[status]} className="text-base">
            {APPLICANT_STATUS_LABELS[status]}
          </Badge>
        </header>

        <section aria-labelledby="contact" className="rounded-3xl border bg-card p-5 sm:p-6">
          <h2 id="contact" className="text-xl font-bold">
            How to reach {applicant.firstName}
          </h2>
          <ul className="mt-3 grid gap-2">
            <li>
              <a href={`mailto:${applicant.email}`} className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline underline-offset-4 wrap-anywhere">
                <Mail className="size-5 shrink-0" aria-hidden="true" />
                {applicant.email}
              </a>
            </li>
            {applicant.phone && (
              <li>
                <a href={`tel:${applicant.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline underline-offset-4">
                  <Phone className="size-5 shrink-0" aria-hidden="true" />
                  {applicant.phone}
                </a>
              </li>
            )}
            {place && (
              <li className="flex min-h-11 items-center gap-2">
                <MapPin className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                {place}
              </li>
            )}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">Applied on {formatDay(marketDay(application.appliedAt))}</p>
        </section>

        <section aria-labelledby="cv-title" className="rounded-3xl border bg-card p-5 sm:p-6">
          <h2 id="cv-title" className="text-xl font-bold">
            CV
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <FileText className="size-10 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-bold wrap-anywhere">{application.cv.filename}</p>
              <p className="text-sm text-muted-foreground">PDF, {formatFileSize(application.cv.sizeBytes)}</p>
            </div>
            <Button onClick={download}>
              <Download aria-hidden="true" />
              Download the CV
            </Button>
          </div>
        </section>

        <section aria-labelledby="letter" className="rounded-3xl border bg-card p-5 sm:p-6">
          <h2 id="letter" className="text-xl font-bold">
            Letter
          </h2>
          {application.coverLetter ? (
            <p className="mt-3 whitespace-pre-line">{application.coverLetter}</p>
          ) : (
            <p className="mt-3 text-muted-foreground">{applicant.firstName} didn&apos;t write a letter.</p>
          )}
        </section>

        <section aria-labelledby="decision" className="rounded-3xl border-2 border-primary/40 bg-card p-5 sm:p-6">
          <h2 id="decision" className="text-xl font-bold">
            Your answer
          </h2>
          <p className="mt-1 text-muted-foreground">
            {status === "ACCEPTED" || status === "REJECTED"
              ? `You answered: ${APPLICANT_STATUS_LABELS[status].toLowerCase()}. You can still change it.`
              : `${applicant.firstName} sees your answer on their applications page.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={() => choose("ACCEPTED")}
              disabled={decide.isPending || status === "ACCEPTED"}
              aria-pressed={status === "ACCEPTED"}
            >
              <Check aria-hidden="true" />
              {status === "ACCEPTED" ? "Accepted" : "Accept"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => choose("REJECTED")}
              disabled={decide.isPending || status === "REJECTED"}
              aria-pressed={status === "REJECTED"}
            >
              <X aria-hidden="true" />
              {status === "REJECTED" ? "Not selected" : "Not this time"}
            </Button>
          </div>
        </section>
      </article>
    </Page>
  );
}
