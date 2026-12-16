"use client";

import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { jobKeys } from "@/features/jobs/queries";
import { meKeys } from "@/features/me/queries";
import { api } from "@/lib/api/endpoints";
import type { CompanyProfileRequest, Decision, JobRequest } from "@/lib/api/requests";
import type { CompanyProfile, Job, JobSummary, OwnJob } from "@/lib/api/schemas";
import { today } from "@/lib/dates";
import { useVisitor } from "@/stores/session";

function useIsCompany() {
  return useVisitor().role === "COMPANY";
}

export function useUpdateCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CompanyProfileRequest) => api.updateMyCompany(body),
    onSuccess: (company) => {
      queryClient.setQueryData(meKeys.company, company);
      void queryClient.invalidateQueries({ queryKey: jobKeys.company(company.id) });
    },
  });
}

/** Logo changes show up everywhere the company's name does, so all of it is loaded again. */
function useLogoChange<T>(send: (value: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: meKeys.company });
      void queryClient.invalidateQueries({ queryKey: meKeys.jobs });
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
      void queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}
export const useUploadLogo = () => useLogoChange((file: File) => api.uploadLogo(file));
export const useDeleteLogo = () => useLogoChange(() => api.deleteLogo());

export function useMyJobs() {
  return useQuery({ queryKey: meKeys.jobs, queryFn: api.myJobs, enabled: useIsCompany() });
}

/** One of the company's own jobs, drafts and closed ones included. */
export function useOwnJob(id: number) {
  return useQuery({
    queryKey: meKeys.job(id),
    queryFn: () => api.job(id),
    enabled: useIsCompany() && Number.isInteger(id) && id > 0,
  });
}

/** After any change to a job: the company's lists, the job itself, and what job seekers see. */
function useJobChanged() {
  const queryClient = useQueryClient();
  return (job?: Job) => {
    if (job) queryClient.setQueryData(meKeys.job(job.id), job);
    void queryClient.invalidateQueries({ queryKey: meKeys.jobs });
    void queryClient.invalidateQueries({ queryKey: ["jobs"] });
  };
}

export function useSaveJob() {
  const changed = useJobChanged();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: JobRequest }) => (id ? api.updateJob(id, body) : api.createJob(body)),
    onSuccess: changed,
  });
}

export function usePublishJob() {
  const changed = useJobChanged();
  return useMutation({ mutationFn: (id: number) => api.publishJob(id), onSuccess: changed });
}

export function useCloseJob() {
  const changed = useJobChanged();
  return useMutation({ mutationFn: (id: number) => api.closeJob(id), onSuccess: changed });
}

export function useDeleteJob() {
  const changed = useJobChanged();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteJob(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: meKeys.job(id) });
      changed();
    },
  });
}

export function useApplicants(jobId: number) {
  return useQuery({ queryKey: meKeys.applicants(jobId), queryFn: () => api.applicants(jobId), enabled: useIsCompany() });
}

/** Whether job seekers can see and apply to the job right now. */
export function isLive(job: Pick<JobSummary, "status" | "expirationDate">, day = today()) {
  return job.status === "PUBLISHED" && job.expirationDate >= day;
}

/** The company's home lists the latest applications from this many jobs. */
export const LISTED_JOBS = 5;

/**
 * The applicants of the jobs most likely to have the latest applications: those with unopened ones first,
 * then the most recently published (at most LISTED_JOBS). `applicants` is undefined while loading.
 */
export function useLatestJobsApplicants(jobs: OwnJob[] | undefined) {
  const listed = (jobs ?? [])
    .filter((job) => job.applicantCount > 0)
    .sort(
      (a, b) =>
        Number(b.newApplicantCount > 0) - Number(a.newApplicantCount > 0) ||
        (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""),
    )
    .slice(0, LISTED_JOBS);
  const results = useQueries({
    queries: listed.map((job) => ({ queryKey: meKeys.applicants(job.id), queryFn: () => api.applicants(job.id) })),
  });
  return listed.map((job, index) => ({ job, applicants: results[index]?.data }));
}

export function useSentInvitations() {
  return useQuery({ queryKey: meKeys.sentInvitations, queryFn: api.sentInvitations, enabled: useIsCompany() });
}

/**
 * Opening an application tells the applicant it was seen, so this loads only when the page is opened, never ahead
 * of time, and isn't loaded again in the background.
 */
export function useApplication(id: number) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: meKeys.application(id),
    queryFn: async () => {
      const application = await api.openApplication(id);
      void queryClient.invalidateQueries({ queryKey: meKeys.applicants(application.jobId) });
      return application;
    },
    enabled: useIsCompany() && Number.isInteger(id) && id > 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}

export function useDecide(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: Decision) => api.decide(id, status),
    onSuccess: (application) => {
      queryClient.setQueryData(meKeys.application(id), application);
      void queryClient.invalidateQueries({ queryKey: meKeys.applicants(application.jobId) });
    },
  });
}

/** What's missing from the company profile before a job can be published. */
export function publishBlockers(company: CompanyProfile | undefined): string[] {
  if (!company) return [];
  return [!company.country && "your country", !company.description && "a description"].filter((item): item is string => Boolean(item));
}
