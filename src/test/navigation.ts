import { vi } from "vitest";

/** A stand-in for Next's router in component tests: tests set the address and check where it went. */
export const navigation = {
  pathname: "/",
  params: {} as Record<string, string>,
  searchParams: new URLSearchParams(),
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

/** Sets where the page "is", e.g. at("/jobs?q=java"). */
export function at(url: string, params: Record<string, string> = {}) {
  const parsed = new URL(url, "http://localhost");
  navigation.pathname = parsed.pathname;
  navigation.searchParams = parsed.searchParams;
  navigation.params = params;
}

export function resetNavigation() {
  at("/");
  for (const fn of [navigation.push, navigation.replace, navigation.back, navigation.refresh, navigation.prefetch]) {
    fn.mockReset();
  }
}
