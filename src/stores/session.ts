import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ROLES, type Role } from "@/lib/api/schemas";

/** What the backend puts in its login token (see JwtService): who, which kind of account, until when. */
const claimsSchema = z.object({ sub: z.string(), role: z.enum(ROLES), exp: z.number() });

export interface Session {
  token: string;
  accountId: number;
  role: Role;
  /** Milliseconds, like Date.now(). */
  expiresAt: number;
}

interface SessionState {
  session: Session | null;
  /** True after the hour-long login ran out, so the login page can explain why it's asking again. */
  expired: boolean;
  /** False until the saved login has been read; nothing about the account may be decided before that. */
  ready: boolean;
  logIn: (token: string) => Session;
  logOut: () => void;
  expire: () => void;
}

/**
 * Reads the token's middle part. We can't check its signature here, and don't need to: the backend does
 * that on every request. Changing the role by hand only changes which menus you see.
 */
export function readToken(token: string): Session {
  const payload = token.split(".")[1] ?? "";
  const json = new TextDecoder().decode(
    Uint8Array.from(atob(payload.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0)),
  );
  const claims = claimsSchema.parse(JSON.parse(json));
  return { token, accountId: Number(claims.sub), role: claims.role, expiresAt: claims.exp * 1000 };
}

export const SESSION_KEY = "jobboard-session";

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      expired: false,
      ready: false,
      logIn: (token) => {
        const session = readToken(token);
        set({ session, expired: false });
        return session;
      },
      logOut: () => set({ session: null, expired: false }),
      expire: () => set((state) => (state.session ? { session: null, expired: true } : state)),
    }),
    {
      name: SESSION_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ session, expired }) => ({ session, expired }),
      // Read in the browser by <Providers>, after the first render: the server can't know who's logged in,
      // and the first browser render has to match the server's HTML.
      skipHydration: true,
      onRehydrateStorage: () => () => useSessionStore.setState({ ready: true }),
    },
  ),
);

/**
 * The token to send, or null. An expired one is dropped here, before sending: the backend answers it with
 * 401 even on public pages, where no token at all would have been fine.
 */
export function currentToken(now: number = Date.now()): string | null {
  const { session, expire } = useSessionStore.getState();
  if (!session) return null;
  if (session.expiresAt <= now) {
    expire();
    return null;
  }
  return session.token;
}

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
