"use client";

import { Check, X } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

interface StatusLineProps {
  /** What the steps are about, for screen readers. */
  label: string;
  steps: string[];
  /** How many steps are done. */
  done: number;
  /** "bad" marks the last finished step with a cross instead of a tick. */
  ending?: "good" | "bad";
}

/** How far along something is: finished steps fill in one after the other. */
export function StatusLine({ label, steps, done, ending = "good" }: StatusLineProps) {
  return (
    <ol aria-label={label} className="flex">
      {steps.map((step, index) => {
        const isDone = index < done;
        const isBad = ending === "bad" && index === done - 1;
        const Icon = isBad ? X : Check;
        return (
          <li
            key={index}
            aria-current={index === done - 1 ? "step" : undefined}
            className="relative flex flex-1 flex-col items-center gap-2 text-center text-sm leading-tight"
          >
            {index > 0 && (
              <span aria-hidden="true" className="absolute top-4 right-[calc(50%+1rem)] h-1 w-[calc(100%-2rem)] -translate-y-1/2 bg-border">
                <motion.span
                  className="block h-full origin-left bg-primary"
                  initial={false}
                  animate={{ scaleX: isDone ? 1 : 0 }}
                  transition={{ duration: 0.5 }}
                />
              </span>
            )}
            <span
              className={cn(
                "relative flex size-8 items-center justify-center rounded-full border-2 transition-colors delay-200 duration-300",
                !isDone && "border-input bg-card",
                isDone && !isBad && "border-primary bg-primary text-primary-foreground",
                isBad && "border-danger bg-danger-soft text-danger",
              )}
            >
              {isDone && <Icon className="size-5" strokeWidth={3} aria-hidden="true" />}
            </span>
            <span className={cn("px-1", isDone ? "font-semibold" : "text-muted-foreground")}>
              {step}
              {" "}<span className="sr-only">{isDone ? "(done)" : "(not yet)"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
