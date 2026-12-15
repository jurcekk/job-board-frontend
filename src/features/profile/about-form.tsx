"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateProfile } from "@/features/me/queries";
import { userProfileRequest } from "@/lib/api/requests";
import type { UserProfile } from "@/lib/api/schemas";
import { COUNTRIES } from "@/lib/countries";
import { showServerErrors } from "@/lib/forms";

const FIELDS = ["firstName", "lastName", "headline", "bio", "phone", "city", "country"] as const;

function formValues(profile: UserProfile) {
  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    headline: profile.headline ?? "",
    bio: profile.bio ?? "",
    phone: profile.phone ?? "",
    city: profile.city ?? "",
    country: profile.country ?? "",
    profilePublic: profile.profilePublic,
  };
}

/** Name, headline, a few words, and how to be reached. */
export function AboutForm({ profile }: { profile: UserProfile }) {
  const form = useForm({ resolver: zodResolver(userProfileRequest), defaultValues: formValues(profile) });
  const [problem, setProblem] = useState<string | null>(null);
  const update = useUpdateProfile();
  const { errors, isDirty } = form.formState;

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((values) => {
        setProblem(null);
        // Visibility is changed with its own switch: always keep what's saved.
        update.mutate(
          { ...values, profilePublic: profile.profilePublic },
          {
            onSuccess: (saved) => {
              form.reset(formValues(saved));
              toast.success("Your details are saved.");
            },
            onError: (error) => setProblem(showServerErrors(error, form.setError, FIELDS)),
          },
        );
      })}
    >
      {problem && (
        <Notice tone="danger" role="alert">
          {problem}
        </Notice>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName?.message}>
          {(control) => <Input {...control} {...form.register("firstName")} autoComplete="given-name" />}
        </Field>
        <Field label="Last name" error={errors.lastName?.message}>
          {(control) => <Input {...control} {...form.register("lastName")} autoComplete="family-name" />}
        </Field>
      </div>
      <Field
        label="What you do, in one line"
        hint="For example: Nurse with 10 years in elderly care."
        optional
        error={errors.headline?.message}
      >
        {(control) => <Input {...control} {...form.register("headline")} maxLength={150} />}
      </Field>
      <Field label="About you" hint="What you're good at, and what you're looking for." optional error={errors.bio?.message}>
        {(control) => <Textarea {...control} {...form.register("bio")} rows={5} maxLength={5000} />}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="City" optional error={errors.city?.message}>
          {(control) => <Input {...control} {...form.register("city")} autoComplete="address-level2" />}
        </Field>
        <Field label="Country" optional error={errors.country?.message}>
          {(control) => (
            <NativeSelect {...control} {...form.register("country")}>
              <NativeSelectOption value="">Not chosen</NativeSelectOption>
              {COUNTRIES.map(({ code, name }) => (
                <NativeSelectOption key={code} value={code}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
      <Field
        label="Phone"
        hint="Only companies you apply to see it."
        optional
        error={errors.phone?.message}
        className="sm:max-w-sm"
      >
        {(control) => <Input {...control} {...form.register("phone")} type="tel" autoComplete="tel" />}
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={update.isPending}>
          {update.isPending ? "Saving…" : "Save my details"}
        </Button>
        {isDirty && <p className="text-muted-foreground">You have changes that aren&apos;t saved yet.</p>}
      </div>
    </form>
  );
}
