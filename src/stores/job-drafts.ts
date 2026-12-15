import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { JobFormValues } from "@/features/job-form/values";

export interface JobDraft {
  values: JobFormValues;
  step: number;
  /** When it was last typed in. */
  at: string;
}

interface JobDraftsState {
  /** By "<account>:new" for a new job, "<account>:<job id>" for changes to a job. */
  drafts: Record<string, JobDraft>;
  keep: (key: string, values: JobFormValues, step: number) => void;
  discard: (key: string) => void;
}

/** Unsaved job forms, kept in the browser so a refresh or a closed tab loses nothing. */
export const useJobDrafts = create<JobDraftsState>()(
  persist(
    (set) => ({
      drafts: {},
      keep: (key, values, step) =>
        // A copy: forms hand over their own live object, which keeps changing.
        set((state) => ({ drafts: { ...state.drafts, [key]: { values: structuredClone(values), step, at: new Date().toISOString() } } })),
      discard: (key) =>
        set((state) => {
          const { [key]: _gone, ...rest } = state.drafts;
          return { drafts: rest };
        }),
    }),
    { name: "jobboard-job-drafts" },
  ),
);

export const draftKey = (accountId: number, jobId?: number) => `${accountId}:${jobId ?? "new"}`;
