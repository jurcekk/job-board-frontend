"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/endpoints";
import { errorMessage, hasStatus } from "@/lib/api/errors";
import { resetPasswordRequest } from "@/lib/api/requests";

const schema = resetPasswordRequest
  .pick({ newPassword: true })
  .extend({ repeat: z.string() })
  .refine(({ newPassword, repeat }) => newPassword === repeat, { path: ["repeat"], message: "The two passwords are different." });

export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { newPassword: "", repeat: "" } });
  const reset = useMutation({
    mutationFn: api.resetPassword,
    onSuccess: () => {
      toast.success("Your password is changed. Log in with the new one.");
      router.replace("/login");
    },
  });
  const { errors } = form.formState;
  const linkBroken = !token || hasStatus(reset.error, 400);

  if (linkBroken) {
    return (
      <Notice tone="warning" role="alert" title="This link doesn't work any more">
        <p>Links work once, for one hour.</p>
        <Button asChild className="justify-self-start">
          <Link href="/forgot-password">Send me a new link</Link>
        </Button>
      </Notice>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(({ newPassword }) => reset.mutate({ token, newPassword }))} noValidate className="grid gap-5">
      {reset.isError && <Notice tone="danger" role="alert">{errorMessage(reset.error)}</Notice>}
      <Field label="New password" hint="At least 8 characters." error={errors.newPassword?.message}>
        {(control) => <PasswordInput {...control} {...form.register("newPassword")} autoComplete="new-password" />}
      </Field>
      <Field label="Type it again" error={errors.repeat?.message}>
        {(control) => <PasswordInput {...control} {...form.register("repeat")} autoComplete="new-password" />}
      </Field>
      <Button type="submit" size="lg" disabled={reset.isPending}>
        {reset.isPending ? "Saving…" : "Save the new password"}
      </Button>
    </form>
  );
}
