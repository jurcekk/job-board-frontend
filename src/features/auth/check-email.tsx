"use client";

import { useMutation } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { EmailLinkHelp } from "@/features/auth/email-link-help";
import { api } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";

const WAIT_SECONDS = 60;

/** After signing up: open the link in the email. Can send it again, once a minute. */
export function CheckEmail() {
  const email = useSearchParams().get("email") ?? "";
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(0);
  const [sent, setSent] = useState(0);
  const resend = useMutation({
    mutationFn: () => api.resendVerification(email),
    onSuccess: () => {
      setNow(Date.now());
      setUntil(Date.now() + WAIT_SECONDS * 1000);
      setSent((count) => count + 1);
    },
  });

  // Counts down to a fixed moment, so the number stays right even if a phone pauses the page.
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  const wait = Math.max(0, Math.ceil((until - now) / 1000));

  return (
    <div className="mx-auto grid w-full max-w-lg justify-items-center gap-6 text-center">
      <motion.span
        initial={{ scale: 0.6, rotate: -12, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
        className="flex size-24 items-center justify-center rounded-full bg-marigold text-marigold-foreground"
      >
        <MailCheck className="size-12" aria-hidden="true" />
      </motion.span>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Check your email</h1>
      <p className="text-lg">
        We sent a link to {email ? <strong className="wrap-anywhere">{email}</strong> : "your email address"}. Open it to confirm
        your address, then you can log in. The link works for 24 hours.
      </p>
      <div className="w-full text-left">
        <EmailLinkHelp email={email} kind="EMAIL_VERIFICATION" version={sent} />
      </div>
      <div className="grid w-full gap-3 rounded-3xl border bg-card p-5 text-left">
        <p className="font-bold">No email?</p>
        <p className="text-muted-foreground">It can take a few minutes. Look in your spam folder too.</p>
        {resend.isError && <Notice tone="danger" role="alert">{errorMessage(resend.error)}</Notice>}
        {sent > 0 && wait > 0 && <Notice tone="success" role="status">We sent a new link. Only the newest link works.</Notice>}
        {email && (
          <Button variant="outline" onClick={() => resend.mutate()} disabled={resend.isPending || wait > 0} className="justify-self-start">
            {wait > 0 ? `You can send another in ${wait} seconds` : "Send the link again"}
          </Button>
        )}
        <p>
          Wrong address?{" "}
          <Link href="/register" className="font-semibold text-primary underline underline-offset-4">
            Sign up again
          </Link>
        </p>
      </div>
    </div>
  );
}
