import { QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "next-themes";
import type { ReactElement } from "react";
import { Toaster } from "@/components/ui/sonner";
import { createQueryClient } from "@/components/layout/providers";
import { api } from "@/lib/api/endpoints";
import { DEMO_COMPANY, DEMO_PASSWORD, DEMO_SEEKER } from "@/lib/demo/seed";
import { useSessionStore } from "@/stores/session";

/**
 * Renders with everything the app's pages need around them. In tests the API is the demo API (see
 * vitest.config.mts), so components meet the backend's real rules and sample data.
 */
export function renderWithApp(ui: ReactElement, options?: RenderOptions) {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });
  const user = userEvent.setup();
  const result = render(
    <ThemeProvider attribute="class">
      <MotionConfig reducedMotion="always">
        <QueryClientProvider client={queryClient}>
          {ui}
          <Toaster />
        </QueryClientProvider>
      </MotionConfig>
    </ThemeProvider>,
    options,
  );
  return { ...result, user, queryClient };
}

/** Logs in through the demo API, like the login page does. */
export async function logInAs(who: "seeker" | "company" | string, password = DEMO_PASSWORD) {
  const email = who === "seeker" ? DEMO_SEEKER : who === "company" ? DEMO_COMPANY : who;
  const { accessToken } = await api.login({ email, password });
  return useSessionStore.getState().logIn(accessToken);
}
