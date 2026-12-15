import { create } from "zustand";
import { clean, type JobFilters } from "@/features/jobs/search-params";

interface FilterDraftState {
  /** The choices made in the filter screen on phones, not yet applied to the search. */
  draft: JobFilters;
  start: (filters: JobFilters) => void;
  change: (patch: Partial<JobFilters>) => void;
  clear: () => void;
}

/**
 * On phones the filters open over the results; nothing changes until "Show 42 jobs" is pressed, so people
 * can try choices without the list jumping behind them. On large screens filters apply at once instead.
 */
export const useFilterDraft = create<FilterDraftState>()((set) => ({
  draft: {},
  start: (filters) => set({ draft: filters }),
  change: (patch) => set((state) => ({ draft: clean({ ...state.draft, ...patch }) })),
  clear: () => set((state) => ({ draft: clean({ q: state.draft.q }) })),
}));
