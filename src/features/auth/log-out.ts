import { api } from "@/lib/api/endpoints";
import { useSessionStore } from "@/stores/session";

/**
 * Logs out. This browser forgets the session at once, so the button always does what it says, even offline.
 * Then the backend ends the login and deletes its cookies; that request finishes even if the person closes
 * the tab or opens another page straight away (keepalive), which matters most on a shared computer.
 */
export async function logOut(): Promise<void> {
  useSessionStore.getState().logOut();
  try {
    await api.logout();
  } catch {
    // Offline: the login cookie runs out on its own within 15 minutes, and the next login replaces it.
  }
}
