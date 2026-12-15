import { create } from "zustand";

interface RouteHistoryState {
  /** The page visited before this one, inside the app; null after opening a link from elsewhere. */
  previous: string | null;
  current: string | null;
  visit: (pathname: string) => void;
}

export const useRouteHistory = create<RouteHistoryState>()((set) => ({
  previous: null,
  current: null,
  visit: (pathname) => set((state) => (state.current === pathname ? state : { previous: state.current, current: pathname })),
}));
