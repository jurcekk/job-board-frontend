"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { PageLoading } from "@/components/shared/page-loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthCard } from "@/features/auth/auth-card";
import { api } from "@/lib/api/endpoints";
import { errorMessage, hasStatus } from "@/lib/api/errors";
import { emailRequest } from "@/lib/api/requests";

/** Opened from the email's link: confirms the address at once. */
export function VerifyEmail() {
  const token = useSearchParams().get("token");
  const verify = useMutation({ mutationFn: api.verifyEmail });
  const started = useRef(false);

  useEffect(() => {
    // A link works once: React's development double-start must not use it twice.
    if (!token || started.current) return;
    started.current = true;
    verify.mutate(token);
  }, [token, verify]);

  if (!token || verify.isError) {
    const expired = !token || hasStatus(verify.error, 400);
    return (
      <AuthCard
        title={expired ? "This link doesn't work any more" : "That didn't work"}
        intro={expired ? "Links work once, for 24 hours. Ask for a new one below." : errorMessage(verify.error)}
      >
        <NewLinkForm />
      </AuthCard>
    );
  }

  if (verify.isSuccess) {
    return (
      <div className="mx-auto grid max-w-lg justify-items-center gap-5 text-center">
        <motion.span
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 14 }}
          className="flex size-24 items-center justify-center rounded-full bg-success-soft text-success"
        >
          <CircleCheck className="size-14" aria-hidden="true" />
        </motion.span>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your email is confirmed</h1>
        <p className="text-lg">Thank you. You can log in now.</p>
        <Button size="lg" asChild>
          <Link href="/login">Log in</Link>
        </Button>
      </div>
    );
  }

  return <PageLoading label="Confirming your email" />;
}

function NewLinkForm() {
  const router = useRouter();
  const form = useForm({ resolver: zodResolver(emailRequest), defaultValues: { email: "" } });
  const resend = useMutation({
    mutationFn: api.resendVerification,
    onSuccess: (_data, email) => router.push(`/check-email?email=${encodeURIComponent(email)}`),
  });
  return (
    <form onSubmit={form.handleSubmit(({ email }) => resend.mutate(email))} noValidate className="grid gap-5">
      {resend.isError && <Notice tone="danger" role="alert">{errorMessage(resend.error)}</Notice>}
      <Field label="Your email" error={form.formState.errors.email?.message}>
        {(control) => <Input {...control} {...form.register("email")} type="email" autoComplete="email" inputMode="email" />}
      </Field>
      <Button type="submit" size="lg" disabled={resend.isPending}>
        Send me a new link
      </Button>
      <p className="text-center">
        Already confirmed?{" "}
        <Link href="/login" className="font-semibold text-primary underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  );
}
