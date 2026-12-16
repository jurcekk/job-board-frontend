"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { RouteTracker } from "@/components/layout/route-tracker";
import { SessionKeeper } from "@/components/layout/session-keeper";
import { Toaster } from "@/components/ui/sonner";
import { ApiError, NO_ANSWER } from "@/lib/api/errors";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // "Not found" or "not allowed" won't change by asking again; a lost connection might.
        retry: (failures, error) =>
          failures < 2 && error instanceof ApiError && (error.status === NO_ANSWER || error.status >= 500),
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient(): QueryClient {
  // On the server, every request gets its own, so visitors never share data.
  if (typeof window === "undefined") return createQueryClient();
  return (browserQueryClient ??= createQueryClient());
}

/** @param nonce lets the theme's small inline script run under the Content-Security-Policy */
export function Providers({ children, nonce }: { children: ReactNode; nonce?: string }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange nonce={nonce}>
      {/* "user": whoever asked their device for less motion gets fades instead of movement. */}
      <MotionConfig reducedMotion="user" transition={{ duration: 0.25, ease: "easeOut" }}>
        <QueryClientProvider client={getQueryClient()}>
          <SessionKeeper />
          <RouteTracker />
          {children}
          <Toaster position="top-center" closeButton toastOptions={{ duration: 7000 }} />
        </QueryClientProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
