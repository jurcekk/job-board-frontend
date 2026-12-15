"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import type { EducationRequest, ExperienceRequest, UserProfileRequest } from "@/lib/api/requests";
import type { JobSummary, SavedJob, UserProfile } from "@/lib/api/schemas";
import { useVisitor } from "@/stores/session";

/**
 * Everything that belongs to the logged-in account starts with "me": SessionKeeper forgets all of it when
 * someone else logs in, so nobody sees the previous person's data.
 */
export const meKeys = {
  all: ["me"] as const,
  profile: ["me", "profile"] as const,
  saved: ["me", "saved"] as const,
  applications: ["me", "applications"] as const,
  invitations: ["me", "invitations"] as const,
  company: ["me", "company"] as const,
  jobs: ["me", "jobs"] as const,
  applicants: (jobId: number) => ["me", "jobs", jobId, "applicants"] as const,
  /** One of the company's own jobs, drafts included. Not under "jobs", so a list refresh doesn't reload it. */
  job: (id: number) => ["me", "job", id] as const,
  application: (id: number) => ["me", "application", id] as const,
  sentInvitations: ["me", "sent-invitations"] as const,
};

function useIsSeeker() {
  const { role } = useVisitor();
  return role === "USER";
}

export function useMyProfile({ enabled = true } = {}) {
  return useQuery({ queryKey: meKeys.profile, queryFn: api.myProfile, enabled: useIsSeeker() && enabled });
}

export function useMyCompany({ enabled = true } = {}) {
  const { role } = useVisitor();
  return useQuery({ queryKey: meKeys.company, queryFn: api.myCompany, enabled: role === "COMPANY" && enabled });
}

export function useSavedJobs() {
  return useQuery({ queryKey: meKeys.saved, queryFn: api.savedJobs, enabled: useIsSeeker() });
}

export function useMyApplications() {
  return useQuery({ queryKey: meKeys.applications, queryFn: api.myApplications, enabled: useIsSeeker() });
}

/** The job seeker's application to this job, if they sent one and didn't withdraw it. */
export function useApplicationFor(jobId: number) {
  const { data } = useMyApplications();
  return data?.find((application) => application.job.id === jobId);
}

export function useIsSaved(jobId: number): boolean {
  const { data } = useSavedJobs();
  return Boolean(data?.some((row) => row.job.id === jobId));
}

/** Saves or un-saves a job. The button changes at once; if the backend says no, it changes back. */
export function useToggleSave() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ job, save }: { job: JobSummary; save: boolean }) => (save ? api.saveJob(job.id) : api.unsaveJob(job.id)),
    onMutate: async ({ job, save }) => {
      await queryClient.cancelQueries({ queryKey: meKeys.saved });
      const previous = queryClient.getQueryData<SavedJob[]>(meKeys.saved);
      queryClient.setQueryData<SavedJob[]>(meKeys.saved, (rows = []) => {
        const others = rows.filter((row) => row.job.id !== job.id);
        return save ? [{ job, savedAt: new Date().toISOString() }, ...others] : others;
      });
      return { previous };
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(meKeys.saved, context?.previous);
      toast.error(errorMessage(error));
    },
    onSuccess: (_data, { job, save }) => {
      if (save) toast.success("Saved. You'll find it under Saved jobs.");
      else toast("Removed from your saved jobs.", { action: { label: "Undo", onClick: () => mutation.mutate({ job, save: true }) } });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: meKeys.saved }),
  });
  return mutation;
}

export function useMyInvitations() {
  return useQuery({ queryKey: meKeys.invitations, queryFn: api.myInvitations, enabled: useIsSeeker() });
}

/** Keeps the cached profile in step with what the backend answered, without loading it again. */
function useProfileUpdate<T>(send: (value: T) => Promise<UserProfile>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: send, onSuccess: (profile) => queryClient.setQueryData(meKeys.profile, profile) });
}

export function useUpdateProfile() {
  return useProfileUpdate((body: UserProfileRequest) => api.updateMyProfile(body));
}

export function useUpdateSkills() {
  return useProfileUpdate((skills: string[]) => api.updateMySkills(skills));
}

/** Anything that changes part of the profile: afterwards the whole profile is loaded again. */
function useProfilePart<T, R>(send: (value: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: send, onSuccess: () => queryClient.invalidateQueries({ queryKey: meKeys.profile }) });
}

export const useUploadCv = () => useProfilePart((file: File) => api.uploadCv(file));
export const useDeleteCv = () => useProfilePart(() => api.deleteMyCv());
export const useSaveExperience = () =>
  useProfilePart(({ id, body }: { id?: number; body: ExperienceRequest }) => (id ? api.updateExperience(id, body) : api.addExperience(body)));
export const useDeleteExperience = () => useProfilePart((id: number) => api.deleteExperience(id));
export const useSaveEducation = () =>
  useProfilePart(({ id, body }: { id?: number; body: EducationRequest }) => (id ? api.updateEducation(id, body) : api.addEducation(body)));
export const useDeleteEducation = () => useProfilePart((id: number) => api.deleteEducation(id));

/** Applying changes the applications, and answers an invitation to the same job. */
export function useApply() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, coverLetter }: { jobId: number; coverLetter: string | null }) => api.apply(jobId, { coverLetter }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: meKeys.applications });
      void queryClient.invalidateQueries({ queryKey: meKeys.invitations });
    },
  });
}

export function useWithdraw() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.withdraw(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKeys.applications }),
  });
}

export function useDeclineInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.declineInvitation(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKeys.invitations }),
  });
}
