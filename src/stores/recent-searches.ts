import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface RecentSearch {
  q: string;
  country?: string;
}

const MAX = 5;

interface RecentSearchState {
  searches: RecentSearch[];
  remember: (search: RecentSearch) => void;
  forget: () => void;
}

/** The last few searches typed on this device, to run again with one tap. Never sent anywhere. */
export const useRecentSearches = create<RecentSearchState>()(
  persist(
    (set) => ({
      searches: [],
      remember: (search) =>
        set((state) => {
          const q = search.q.trim();
          if (!q) return state;
          const same = (other: RecentSearch) => other.q.toLowerCase() === q.toLowerCase() && other.country === search.country;
          return { searches: [{ q, country: search.country }, ...state.searches.filter((other) => !same(other))].slice(0, MAX) };
        }),
      forget: () => set({ searches: [] }),
    }),
    { name: "jobboard-recent-searches", storage: createJSONStorage(() => localStorage) },
  ),
);
