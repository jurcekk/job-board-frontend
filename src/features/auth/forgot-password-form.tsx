"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmailLinkHelp } from "@/features/auth/email-link-help";
import { api } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { emailRequest } from "@/lib/api/requests";

export function ForgotPasswordForm() {
  const form = useForm({ resolver: zodResolver(emailRequest), defaultValues: { email: "" } });
  const send = useMutation({ mutationFn: api.forgotPassword });

  if (send.isSuccess) {
    return (
      <div className="grid gap-5">
        <Notice tone="success" role="status" title="Check your email">
          If there&apos;s an account for <strong className="wrap-anywhere">{send.variables}</strong>, we&apos;ve sent it a link to
          choose a new password. The link works for one hour.
        </Notice>
        <EmailLinkHelp email={send.variables} kind="PASSWORD_RESET" />
        <Button variant="outline" onClick={() => send.reset()}>
          Use another email address
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(({ email }) => send.mutate(email))} noValidate className="grid gap-5">
      {send.isError && <Notice tone="danger" role="alert">{errorMessage(send.error)}</Notice>}
      <Field label="Your email" error={form.formState.errors.email?.message}>
        {(control) => <Input {...control} {...form.register("email")} type="email" autoComplete="email" inputMode="email" />}
      </Field>
      <Button type="submit" size="lg" disabled={send.isPending}>
        {send.isPending ? "Sending…" : "Send me a link"}
      </Button>
      <Link href="/login" className="justify-self-center font-semibold text-primary underline underline-offset-4">
        Back to log in
      </Link>
    </form>
  );
}
