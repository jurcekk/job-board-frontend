"use client";

import { RotateCcw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { IS_DEMO } from "@/lib/config";
import { useSessionStore } from "@/stores/session";

/** Only in demo mode: says that nothing here is real, and brings the sample data back. */
export function DemoBanner() {
  const queryClient = useQueryClient();
  if (!IS_DEMO) return null;

  async function startOver() {
    const { resetDemo } = await import("@/lib/demo/server");
    resetDemo();
    useSessionStore.getState().logOut();
    await queryClient.resetQueries();
    toast.success("The demo is back to how it started.");
  }

  return (
    <aside aria-label="Demo" className="bg-marigold text-marigold-foreground">
      <div className="page-x flex items-center justify-between gap-4 text-sm">
        <p className="py-2">
          <strong>Demo.</strong> Sample jobs and people, saved only in this browser.
        </p>
        <button
          type="button"
          onClick={startOver}
          className="flex min-h-11 shrink-0 items-center gap-1.5 font-semibold underline underline-offset-4"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Start over
        </button>
      </div>
    </aside>
  );
}
