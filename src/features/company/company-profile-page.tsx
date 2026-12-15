"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { toast } from "sonner";
import { CompanyMark } from "@/components/shared/company-mark";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { Field } from "@/components/shared/field";
import { FileDrop } from "@/components/shared/file-drop";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { publishBlockers, useDeleteLogo, useUpdateCompany, useUploadLogo } from "@/features/company/queries";
import { useIndustries } from "@/features/jobs/queries";
import { useMyCompany } from "@/features/me/queries";
import { usePageTitle } from "@/hooks/use-page-title";
import { errorMessage } from "@/lib/api/errors";
import { companyProfileRequest, type CompanyProfileRequest } from "@/lib/api/requests";
import { COMPANY_SIZES, type CompanyProfile, type ReferenceItem } from "@/lib/api/schemas";
import { COUNTRIES } from "@/lib/countries";
import { showServerErrors } from "@/lib/forms";
import { COMPANY_SIZE_LABELS } from "@/lib/labels";

const FIELDS = ["name", "description", "websiteUrl", "industryId", "companySize", "city", "country"] as const;

function formValues(company: CompanyProfile) {
  return {
    name: company.name,
    description: company.description ?? "",
    websiteUrl: company.websiteUrl ?? "",
    industryId: company.industry?.id ?? null,
    companySize: company.companySize,
    city: company.city ?? "",
    country: company.country ?? "",
  };
}

export function CompanyProfilePage() {
  const company = useMyCompany();
  const industries = useIndustries();
  usePageTitle("Company profile");

  const problem = company.error ?? industries.error;
  if (problem) return <Page><ProblemNote error={problem} onRetry={() => void Promise.all([company.refetch(), industries.refetch()])} /></Page>;
  if (!company.data || !industries.data) return <PageLoading label="Loading your company profile" />;
  const blockers = publishBlockers(company.data);

  return (
    <Page>
      <PageHeader
        title="Company profile"
        action={
          <Button asChild variant="outline">
            <Link href={`/companies/${company.data.id}`}>
              <ExternalLink aria-hidden="true" />
              See your public page
            </Link>
          </Button>
        }
      >
        Job seekers see this next to every job you post.
      </PageHeader>
      <div className="grid gap-6">
        {blockers.length > 0 && (
          <Notice tone="warning" title="Needed before you can publish jobs">
            Add {blockers.join(" and ")} below.
          </Notice>
        )}
        <SectionCard id="logo" title="Logo" text="Shown next to your company's name. A square picture looks best.">
          <Logo company={company.data} />
        </SectionCard>
        <SectionCard id="details" title="About the company" text="The description and the country are needed before you can publish jobs.">
          <DetailsForm company={company.data} industries={industries.data} />
        </SectionCard>
      </div>
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="page-x max-w-3xl py-8 lg:py-12">{children}</div>;
}

function Logo({ company }: { company: CompanyProfile }) {
  const upload = useUploadLogo();
  const remove = useDeleteLogo();
  return (
    <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start">
      <div className="flex flex-col items-center gap-3">
        <CompanyMark company={company} className="size-28 text-3xl" />
        {company.logoUrl && (
          <ConfirmButton
            variant="ghost"
            aria-label="Delete the logo"
            title="Delete the logo?"
            description="Your company's initials are shown instead."
            confirm="Yes, delete it"
            busyLabel="Deleting…"
            onConfirm={() =>
              remove.mutateAsync().then(
                () => toast.success("The logo is deleted."),
                (error) => {
                  toast.error(errorMessage(error));
                  throw error;
                },
              )
            }
          >
            <Trash2 aria-hidden="true" />
            Delete
          </ConfirmButton>
        )}
      </div>
      <FileDrop
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        extensions={["png", "jpg", "jpeg", "webp"]}
        maxBytes={2 * 1024 * 1024}
        kind="PNG, JPEG or WebP"
        label={company.logoUrl ? "Choose a new picture" : "Choose a picture"}
        busy={upload.isPending}
        error={upload.error ? errorMessage(upload.error) : null}
        onFile={(file) => upload.mutate(file, { onSuccess: () => toast.success("The logo is saved.") })}
      />
    </div>
  );
}

function DetailsForm({ company, industries }: { company: CompanyProfile; industries: ReferenceItem[] }) {
  const form = useForm<z.input<typeof companyProfileRequest>, unknown, CompanyProfileRequest>({
    resolver: zodResolver(companyProfileRequest),
    defaultValues: formValues(company),
  });
  const update = useUpdateCompany();
  const [problem, setProblem] = useState<string | null>(null);
  const { errors, isDirty } = form.formState;

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((body) => {
        setProblem(null);
        update.mutate(body, {
          onSuccess: (saved) => {
            form.reset(formValues(saved));
            toast.success("Your company profile is saved.");
          },
          onError: (error) => setProblem(showServerErrors(error, form.setError, FIELDS)),
        });
      })}
    >
      {problem && (
        <Notice tone="danger" role="alert">
          {problem}
        </Notice>
      )}
      <Field label="Company name" error={errors.name?.message}>
        {(control) => <Input {...control} {...form.register("name")} autoComplete="organization" />}
      </Field>
      <Field
        label="Description"
        hint="What you do and what it's like to work with you."
        error={errors.description?.message}
      >
        {(control) => <Textarea {...control} {...form.register("description")} rows={6} maxLength={5000} />}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Industry" optional error={errors.industryId?.message}>
          {(control) => (
            <NativeSelect {...control} {...form.register("industryId", { setValueAs: (value) => (value === "" || value === null ? null : Number(value)) })}>
              <NativeSelectOption value="">Not chosen</NativeSelectOption>
              {industries.map((item) => (
                <NativeSelectOption key={item.id} value={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Size" optional error={errors.companySize?.message}>
          {(control) => (
            <NativeSelect {...control} {...form.register("companySize", { setValueAs: (value) => value || null })}>
              <NativeSelectOption value="">Not chosen</NativeSelectOption>
              {COMPANY_SIZES.map((size) => (
                <NativeSelectOption key={size} value={size}>
                  {COMPANY_SIZE_LABELS[size]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="City" optional error={errors.city?.message}>
          {(control) => <Input {...control} {...form.register("city")} autoComplete="address-level2" />}
        </Field>
        <Field label="Country" error={errors.country?.message}>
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
      <Field label="Website" optional hint="For example https://example.com" error={errors.websiteUrl?.message}>
        {(control) => <Input {...control} {...form.register("websiteUrl")} type="url" inputMode="url" autoComplete="url" />}
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={update.isPending}>
          {update.isPending ? "Saving…" : "Save the profile"}
        </Button>
        {isDirty && <p className="text-muted-foreground">You have changes that aren&apos;t saved yet.</p>}
      </div>
    </form>
  );
}
