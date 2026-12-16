"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Building2, LogIn, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/endpoints";
import { errorMessage, hasStatus } from "@/lib/api/errors";
import { loginRequest, type LoginRequest } from "@/lib/api/requests";
import { IS_DEMO } from "@/lib/config";
import { DEMO_COMPANY, DEMO_PASSWORD, DEMO_SEEKER } from "@/lib/demo/accounts";
import { HOME_OF, safeNext } from "@/lib/paths";
import { useSessionStore, useVisitor } from "@/stores/session";

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const visitor = useVisitor();
  const expired = useSessionStore((state) => state.expired);
  const logIn = useSessionStore((state) => state.logIn);
  const [unverified, setUnverified] = useState<string | null>(null);

  const form = useForm({ resolver: zodResolver(loginRequest), defaultValues: { email: "", password: "" } });
  const login = useMutation({
    mutationFn: api.login,
    onSuccess: (account) => void logIn(account),
    onError: (error, { email }) => setUnverified(hasStatus(error, 403) ? email : null),
  });
  const resend = useMutation({
    mutationFn: api.resendVerification,
    onSuccess: (_data, email) => router.push(`/check-email?email=${encodeURIComponent(email)}`),
  });

  // Logged in, now or already: go on to where they were going.
  useEffect(() => {
    if (visitor.status === "in") router.replace(next ?? HOME_OF[visitor.role]);
  }, [visitor, next, router]);

  const submit = form.handleSubmit((values: LoginRequest) => login.mutate(values));
  const busy = login.isPending || visitor.status === "in";

  return (
    <div className="grid gap-6">
      {expired && (
        <Notice role="status" title="You were logged out">
          To keep your account safe, a login ends after 30 days away, or when the password changes. Please log in again.
        </Notice>
      )}
      {next && !expired && <Notice role="status">Please log in to continue.</Notice>}

      <form onSubmit={submit} noValidate className="grid gap-5">
        {login.error && !unverified && (
          <Notice tone="danger" role="alert">
            {errorMessage(login.error)}
          </Notice>
        )}
        {unverified && (
          <Notice tone="warning" role="alert" title="Please confirm your email first">
            <p>We sent a link to {unverified} when you signed up. Open it, then log in here.</p>
            <Button type="button" variant="outline" className="justify-self-start" onClick={() => resend.mutate(unverified)} disabled={resend.isPending}>
              Send me a new link
            </Button>
          </Notice>
        )}

        <Field label="Email" error={form.formState.errors.email?.message}>
          {(control) => <Input {...control} {...form.register("email")} type="email" autoComplete="email" inputMode="email" />}
        </Field>
        <Field label="Password" error={form.formState.errors.password?.message}>
          {(control) => <PasswordInput {...control} {...form.register("password")} autoComplete="current-password" />}
        </Field>

        <Button type="submit" size="lg" disabled={busy}>
          <LogIn aria-hidden="true" />
          {busy ? "Logging in…" : "Log in"}
        </Button>
        <Link href="/forgot-password" className="justify-self-center font-semibold text-primary underline underline-offset-4">
          Forgot your password?
        </Link>
      </form>

      <p className="border-t pt-5 text-center">
        New here?{" "}
        <Link href="/register" className="font-semibold text-primary underline underline-offset-4">
          Create a free account
        </Link>
      </p>

      {IS_DEMO && (
        <div className="rounded-2xl bg-marigold-soft p-4">
          <p className="font-bold">Demo: try it without signing up</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button variant="outline" disabled={busy} onClick={() => login.mutate({ email: DEMO_SEEKER, password: DEMO_PASSWORD })}>
              <UserRound aria-hidden="true" />
              As a job seeker
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => login.mutate({ email: DEMO_COMPANY, password: DEMO_PASSWORD })}>
              <Building2 aria-hidden="true" />
              As a company
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
