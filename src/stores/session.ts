import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Account, Role } from "@/lib/api/schemas";

/**
 * Who is logged in, so pages can show the right menus at once. Not the login itself: that lives in httpOnly
 * cookies this code can't read, and the backend checks it on every request. Changing this by hand only
 * changes which menus you see.
 */
export interface Session {
  accountId: number;
  role: Role;
  email: string;
}

interface SessionState {
  session: Session | null;
  /** True after the login ended on its own, so the login page can explain why it's asking again. */
  expired: boolean;
  /** False until the saved session has been read; nothing about the account may be decided before that. */
  ready: boolean;
  logIn: (account: Account) => Session;
  /** Forgets the session here. The cookies are ended by the backend (POST /auth/logout). */
  logOut: () => void;
  expire: () => void;
}

export const SESSION_KEY = "jobboard-session";

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      expired: false,
      ready: false,
      logIn: (account) => {
        const session = { accountId: account.id, role: account.role, email: account.email };
        set({ session, expired: false });
        return session;
      },
      logOut: () => set({ session: null, expired: false }),
      expire: () => set((state) => (state.session ? { session: null, expired: true } : state)),
    }),
    {
      name: SESSION_KEY,
      // Earlier versions kept the token itself; those sessions are dropped, and their owners log in again once.
      version: 2,
      migrate: () => ({ session: null, expired: false }),
      storage: createJSONStorage(() => localStorage),
      partialize: ({ session, expired }) => ({ session, expired }),
      // Read in the browser by <Providers>, after the first render: the server can't know who's logged in,
      // and the first browser render has to match the server's HTML.
      skipHydration: true,
      onRehydrateStorage: () => () => useSessionStore.setState({ ready: true }),
    },
  ),
);

export type Visitor =
  | { status: "loading"; role: null; accountId: null }
  | { status: "guest"; role: null; accountId: null }
  | { status: "in"; role: Role; accountId: number };

const LOADING: Visitor = { status: "loading", role: null, accountId: null };
const GUEST: Visitor = { status: "guest", role: null, accountId: null };

/** Who is looking at the page. */
export function useVisitor(): Visitor {
  const ready = useSessionStore((state) => state.ready);
  const session = useSessionStore((state) => state.session);
  if (!ready) return LOADING;
  return session ? { status: "in", role: session.role, accountId: session.accountId } : GUEST;
}
