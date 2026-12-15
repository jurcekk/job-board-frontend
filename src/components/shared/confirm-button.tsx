"use client";

import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface ConfirmButtonProps {
  /** The button that opens the question. */
  children: ReactNode;
  /**
   * Its accessible name, when the visible words aren't enough, e.g. "Delete Backend Developer". It must start with
   * the visible words, so people using voice control can say what they see.
   */
  "aria-label"?: string;
  variant?: "outline" | "ghost" | "destructive";
  title: string;
  description: ReactNode;
  /** "Yes, withdraw it" */
  confirm: string;
  /** "No, keep it" */
  cancel?: string;
  /** The question stays open (and its button says it's busy) until this is done. Throwing keeps it open. */
  onConfirm: () => Promise<unknown>;
  busyLabel?: string;
  destructive?: boolean;
}

/** Anything that can't be undone asks first, in plain words, with "No" as the safe default. */
export function ConfirmButton({
  children,
  variant = "outline",
  title,
  description,
  confirm,
  cancel = "No, keep it",
  onConfirm,
  busyLabel = "One moment…",
  destructive = true,
  ...rest
}: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      // The caller shows the problem; the question stays open so it can be tried again.
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button variant={variant} size="sm" aria-label={rest["aria-label"]}>
          {children}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{cancel}</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              void run();
            }}
          >
            {busy ? busyLabel : confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
