"use client";

import { Bookmark } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useIsSaved, useToggleSave } from "@/features/me/queries";
import type { JobSummary } from "@/lib/api/schemas";
import { loginHref } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { useVisitor } from "@/stores/session";

/** Keeps a job for later. Guests are asked to log in first; companies don't save jobs. Small on cards, large on a job's page. */
export function SaveButton({ job, size = "sm", className }: { job: JobSummary; size?: "sm" | "lg"; className?: string }) {
  const { status, role } = useVisitor();
  const pathname = usePathname();
  const saved = useIsSaved(job.id);
  const toggle = useToggleSave();

  if (status === "loading" || role === "COMPANY") return null;

  if (status === "guest") {
    return (
      <Button variant="outline" size={size} asChild className={className}>
        <Link href={loginHref(pathname)}>
          <Bookmark aria-hidden="true" />
          Save{" "}<span className="sr-only">{job.title} (log in first)</span>
        </Link>
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      size={size}
      aria-pressed={saved}
      onClick={() => toggle.mutate({ job, save: !saved })}
      className={cn(saved && "border-primary text-primary", className)}
    >
      <motion.span
        key={String(saved)}
        initial={saved ? { scale: 0.4 } : false}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 12 }}
        className="flex"
      >
        <Bookmark aria-hidden="true" className={cn("size-5", saved && "fill-current")} />
      </motion.span>
      {saved ? "Saved" : "Save"}
      {" "}<span className="sr-only">{job.title}</span>
    </Button>
  );
}
