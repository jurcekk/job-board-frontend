"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Building2, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/endpoints";
import { hasStatus } from "@/lib/api/errors";
import { registerCompanyRequest, registerUserRequest } from "@/lib/api/requests";
import { showServerErrors } from "@/lib/forms";
import { cn } from "@/lib/utils";

type Kind = "USER" | "COMPANY";

const KINDS = [
  { value: "USER" as const, icon: UserRound, title: "I'm looking for work", text: "Search jobs, save them and apply." },
  { value: "COMPANY" as const, icon: Building2, title: "I'm hiring", text: "Post jobs and find people for your company." },
];

const PASSWORD_HINT = "At least 8 characters. A short sentence is easy to remember and hard to guess.";

export function RegisterForm() {
  const params = useSearchParams();
  const [kind, setKind] = useState<Kind>(params.get("type") === "company" ? "COMPANY" : "USER");

  return (
    <div className="grid gap-6">
      <fieldset>
        <legend className="mb-3 font-semibold">Which account do you need?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {KINDS.map(({ value, icon: Icon, title, text }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer gap-3 rounded-2xl border-2 p-4 transition-colors has-focus-visible:ring-4 has-focus-visible:ring-ring/60",
                kind === value ? "border-primary bg-secondary" : "border-input hover:border-primary/50",
              )}
            >
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="sr-only" />
              <Icon className="mt-0.5 size-7 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="block font-bold">{title}</span>
                <span className="block text-sm text-muted-foreground">{text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {kind === "USER" ? <SeekerForm /> : <CompanyForm />}
      <p className="border-t pt-5 text-center">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary underline underline-offset-4">
          Log in
        </Link>
      </p>
    </div>
  );
}

function useRegister<T extends { email: string }>(send: (values: T) => Promise<unknown>) {
  const router = useRouter();
  return useMutation({
    mutationFn: send,
    onSuccess: (_data, { email }) => router.push(`/check-email?email=${encodeURIComponent(email)}`),
  });
}

function SeekerForm() {
  const form = useForm({
    resolver: zodResolver(registerUserRequest),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });
  const register = useRegister(api.registerUser);
  const [problem, setProblem] = useState<string | null>(null);
  const { errors } = form.formState;

  const submit = form.handleSubmit((values) =>
    register.mutate(values, {
      onError: (error) => {
        if (hasStatus(error, 409)) form.setError("email", { message: TAKEN }, { shouldFocus: true });
        else setProblem(showServerErrors(error, form.setError, ["firstName", "lastName", "email", "password"]));
      },
    }),
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName?.message}>
          {(control) => <Input {...control} {...form.register("firstName")} autoComplete="given-name" />}
        </Field>
        <Field label="Last name" error={errors.lastName?.message}>
          {(control) => <Input {...control} {...form.register("lastName")} autoComplete="family-name" />}
        </Field>
      </div>
      <EmailAndPassword
        email={form.register("email")}
        password={form.register("password")}
        emailError={errors.email?.message}
        passwordError={errors.password?.message}
      />
      <Button type="submit" size="lg" disabled={register.isPending}>
        {register.isPending ? "Creating your account…" : "Create my account"}
      </Button>
    </form>
  );
}

function CompanyForm() {
  const form = useForm({ resolver: zodResolver(registerCompanyRequest), defaultValues: { name: "", email: "", password: "" } });
  const register = useRegister(api.registerCompany);
  const [problem, setProblem] = useState<string | null>(null);
  const { errors } = form.formState;

  const submit = form.handleSubmit((values) =>
    register.mutate(values, {
      onError: (error) => {
        if (hasStatus(error, 409)) form.setError("email", { message: TAKEN }, { shouldFocus: true });
        else setProblem(showServerErrors(error, form.setError, ["name", "email", "password"]));
      },
    }),
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
      <Field label="Company name" error={errors.name?.message}>
        {(control) => <Input {...control} {...form.register("name")} autoComplete="organization" />}
      </Field>
      <EmailAndPassword
        email={form.register("email")}
        password={form.register("password")}
        emailError={errors.email?.message}
        passwordError={errors.password?.message}
      />
      <Button type="submit" size="lg" disabled={register.isPending}>
        {register.isPending ? "Creating your account…" : "Create the company account"}
      </Button>
    </form>
  );
}

const TAKEN = "There's already an account with this email.";

function EmailAndPassword({
  email, password, emailError, passwordError,
}: {
  email: UseFormRegisterReturn;
  password: UseFormRegisterReturn;
  emailError?: string;
  passwordError?: string;
}) {
  return (
    <>
      <Field label="Email" hint="We'll send a link to confirm it." error={emailError}>
        {(control) => <Input {...control} {...email} type="email" autoComplete="email" inputMode="email" />}
      </Field>
      {emailError === TAKEN && (
        <p className="-mt-2">
          <Link href="/login" className="font-semibold text-primary underline underline-offset-4">
            Log in instead
          </Link>{" "}
          or{" "}
          <Link href="/forgot-password" className="font-semibold text-primary underline underline-offset-4">
            reset your password
          </Link>
        </p>
      )}
      <Field label="Password" hint={PASSWORD_HINT} error={passwordError}>
        {(control) => <PasswordInput {...control} {...password} autoComplete="new-password" />}
      </Field>
    </>
  );
}
