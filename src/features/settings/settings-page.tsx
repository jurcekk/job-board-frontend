"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOut, Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { PasswordInput } from "@/components/shared/password-input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useMyCompany, useMyProfile } from "@/features/me/queries";
import { useHydrated } from "@/hooks/use-hydrated";
import { api } from "@/lib/api/endpoints";
import { hasStatus } from "@/lib/api/errors";
import { changePasswordRequest, deleteAccountRequest } from "@/lib/api/requests";
import type { Role } from "@/lib/api/schemas";
import { showServerErrors } from "@/lib/forms";
import { useSessionStore, useVisitor } from "@/stores/session";

export function SettingsPage() {
  const { role } = useVisitor();
  const { data: profile } = useMyProfile();
  const { data: company } = useMyCompany();
  const email = profile?.email ?? company?.email;

  return (
    <div className="page-x max-w-3xl py-8 lg:py-12">
      <h1 className="text-4xl font-extrabold tracking-tight">Settings</h1>
      <p className="mt-2 min-h-7 text-lg text-muted-foreground">{email && <>You&apos;re logged in as <strong className="wrap-anywhere text-foreground">{email}</strong>.</>}</p>
      <div className="mt-8 grid gap-6">
        <Section title="Colors" text="Light, dark, or the same as your device.">
          <ColorChoice />
        </Section>
        <Section title="Change your password">
          <ChangePassword />
        </Section>
        <Section title="Log out" text="On a shared computer, log out when you're done.">
          <LogOutButton />
        </Section>
        {role && <DeleteAccount role={role} />}
      </div>
    </div>
  );
}

function Section({ title, text, children, danger }: { title: string; text?: ReactNode; children: ReactNode; danger?: boolean }) {
  return (
    <section className={danger ? "rounded-3xl border-2 border-danger/40 p-5 sm:p-7" : "rounded-3xl border bg-card p-5 sm:p-7"}>
      <h2 className="text-2xl font-bold">{title}</h2>
      {text && <div className="mt-1 text-muted-foreground">{text}</div>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Same as my device", icon: Monitor },
];

function ColorChoice() {
  const { theme, setTheme } = useTheme();
  // The saved choice is only known in the browser.
  const mounted = useHydrated();

  return (
    <RadioGroup aria-label="Colors" value={mounted ? theme : undefined} onValueChange={setTheme} className="grid gap-3 sm:grid-cols-3">
      {THEMES.map(({ value, label, icon: Icon }) => (
        <label
          key={value}
          className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-input px-4 py-3 font-semibold has-data-checked:border-primary has-data-checked:bg-secondary"
        >
          <RadioGroupItem value={value} />
          <Icon className="size-5" aria-hidden="true" />
          {label}
        </label>
      ))}
    </RadioGroup>
  );
}

function ChangePassword() {
  const form = useForm({ resolver: zodResolver(changePasswordRequest), defaultValues: { currentPassword: "", newPassword: "" } });
  const [problem, setProblem] = useState<string | null>(null);
  const change = useMutation({
    mutationFn: api.changePassword,
    onSuccess: () => {
      form.reset();
      toast.success("Your password is changed.");
    },
    onError: (error) => {
      if (hasStatus(error, 400) && /current password/i.test(error.message)) {
        form.setError("currentPassword", { message: "This isn't your current password." }, { shouldFocus: true });
      } else setProblem(showServerErrors(error, form.setError, ["currentPassword", "newPassword"]));
    },
  });
  const { errors } = form.formState;

  return (
    <form
      onSubmit={form.handleSubmit((values) => {
        setProblem(null);
        change.mutate(values);
      })}
      noValidate
      className="grid gap-5"
    >
      {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
      <Field label="Current password" error={errors.currentPassword?.message}>
        {(control) => <PasswordInput {...control} {...form.register("currentPassword")} autoComplete="current-password" />}
      </Field>
      <Field label="New password" hint="At least 8 characters." error={errors.newPassword?.message}>
        {(control) => <PasswordInput {...control} {...form.register("newPassword")} autoComplete="new-password" />}
      </Field>
      <Button type="submit" disabled={change.isPending} className="justify-self-start">
        {change.isPending ? "Saving…" : "Change the password"}
      </Button>
    </form>
  );
}

function LogOutButton() {
  const router = useRouter();
  const logOut = useSessionStore((state) => state.logOut);
  return (
    <Button
      variant="outline"
      onClick={() => {
        logOut();
        router.push("/");
        toast.success("You're logged out.");
      }}
    >
      <LogOut aria-hidden="true" />
      Log out
    </Button>
  );
}

const WHAT_IS_DELETED: Record<Role, string> = {
  USER: "Your profile, CV, applications, saved jobs and invitations are deleted for good. Companies you applied to no longer see your application.",
  COMPANY: "Your company page and all your jobs disappear from the site. People who applied see the job as removed. You can sign up again with the same email later.",
};

function DeleteAccount({ role }: { role: Role }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const logOut = useSessionStore((state) => state.logOut);
  const [confirming, setConfirming] = useState(false);
  const form = useForm({ resolver: zodResolver(deleteAccountRequest), defaultValues: { password: "" } });
  const remove = useMutation({
    mutationFn: api.deleteAccount,
    onSuccess: () => {
      logOut();
      queryClient.clear();
      router.replace("/");
      toast.success("Your account is deleted. Thank you for using Job Board.");
    },
    onError: (error) => {
      setConfirming(false);
      if (hasStatus(error, 400)) form.setError("password", { message: "This isn't your password." }, { shouldFocus: true });
    },
  });

  return (
    <Section title="Delete your account" text={WHAT_IS_DELETED[role]} danger>
      <form onSubmit={form.handleSubmit(() => setConfirming(true))} noValidate className="grid gap-5">
        {remove.isError && !hasStatus(remove.error, 400) && (
          <Notice tone="danger" role="alert">
            {remove.error.message}
          </Notice>
        )}
        <Field label="Your password" hint="To be sure it's you." error={form.formState.errors.password?.message}>
          {(control) => <PasswordInput {...control} {...form.register("password")} autoComplete="current-password" />}
        </Field>
        <Button type="submit" variant="destructive" className="justify-self-start">
          <Trash2 aria-hidden="true" />
          Delete my account
        </Button>
      </form>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account for good?</AlertDialogTitle>
            <AlertDialogDescription>This can&apos;t be undone. {WHAT_IS_DELETED[role]}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No, keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                remove.mutate(form.getValues("password"));
              }}
            >
              {remove.isPending ? "Deleting…" : "Yes, delete it"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  );
}
