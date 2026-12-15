"use client";

import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { BackLink } from "@/components/shared/back-link";
import { useOwnJob } from "@/features/company/queries";
import { JobForm } from "@/features/job-form/job-form";
import { JobGone } from "@/features/jobs/job-page";
import { useCategories } from "@/features/jobs/queries";
import { useMyCompany } from "@/features/me/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { hasStatus } from "@/lib/api/errors";
import { useVisitor } from "@/stores/session";

export function NewJobPage() {
  const company = useMyCompany();
  const categories = useCategories();
  const { accountId } = useVisitor();
  usePageTitle("Post a job");

  const problem = company.error ?? categories.error;
  return (
    <div className="page-x py-8 lg:py-12">
      <BackLink fallback="/hiring/jobs">Back to your jobs</BackLink>
      <PageHeader title="Post a job">Four short steps. You see the job as job seekers will, while you write it.</PageHeader>
      {problem ? (
        <ProblemNote error={problem} onRetry={() => void Promise.all([company.refetch(), categories.refetch()])} />
      ) : company.data && categories.data && accountId ? (
        <JobForm company={company.data} categories={categories.data} accountId={accountId} />
      ) : (
        <PageLoading />
      )}
    </div>
  );
}

export function EditJobPage({ id }: { id: number }) {
  const job = useOwnJob(id);
  const company = useMyCompany();
  const categories = useCategories();
  const { accountId } = useVisitor();
  usePageTitle(job.data && `Change: ${job.data.title}`);

  if (hasStatus(job.error, 404) || !Number.isInteger(id)) return <div className="page-x py-10"><JobGone /></div>;
  const problem = job.error ?? company.error ?? categories.error;
  return (
    <div className="page-x py-8 lg:py-12">
      <BackLink fallback="/hiring/jobs">Back to your jobs</BackLink>
      <PageHeader title={job.data ? `Change “${job.data.title}”` : "Change the job"}>
        {job.data?.status === "PUBLISHED" ? "Changes show up for job seekers as soon as you save them." : "Only you can see this job until it's published."}
      </PageHeader>
      {problem ? (
        <ProblemNote error={problem} onRetry={() => void Promise.all([job.refetch(), company.refetch(), categories.refetch()])} />
      ) : job.data && company.data && categories.data && accountId ? (
        <JobForm job={job.data} company={company.data} categories={categories.data} accountId={accountId} />
      ) : (
        <PageLoading />
      )}
    </div>
  );
}
