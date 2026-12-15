import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { navigation, resetNavigation } from "@/test/navigation";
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
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => {};

beforeEach(() => {
  localStorage.clear();
  useSessionStore.setState({ session: null, expired: false, ready: true });
  resetNavigation();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
