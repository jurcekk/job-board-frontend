import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { matchMediaFor } from "@/test/media";
import { navigation, resetNavigation } from "@/test/navigation";
import { useJobDrafts } from "@/stores/job-drafts";
import { useSessionStore } from "@/stores/session";

vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  usePathname: () => navigation.pathname,
  useSearchParams: () => navigation.searchParams,
  useParams: () => navigation.params,
  notFound: () => {
    throw new Error("notFound()");
  },
  redirect: (url: string) => {
    throw new Error(`redirect(${url})`);
  },
}));

// jsdom lacks what Motion and Radix look for in a real browser.
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
Object.assign(globalThis, { ResizeObserver: Observer, IntersectionObserver: Observer });
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
// Node has its own versions, which can't read jsdom's files.
URL.createObjectURL = () => "blob:test";
URL.revokeObjectURL = () => {};

beforeEach(() => {
  matchMediaFor("nothing matches this");
  localStorage.clear();
  sessionStorage.clear();
  useSessionStore.setState({ session: null, expired: false, ready: true });
  // Stores kept in the browser also live in memory: each test starts without what an earlier one left.
  useJobDrafts.setState({ drafts: {} });
  resetNavigation();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
