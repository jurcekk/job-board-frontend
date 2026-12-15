import type { z } from "zod";
import { jobRequest } from "@/lib/api/requests";
import type { CompanyProfile, Job, ReferenceItem } from "@/lib/api/schemas";
import { addDays, today } from "@/lib/dates";
import { NOT_CHOSEN } from "@/features/jobs/job-facts";

/** What the form holds while it's being filled in: like a job request, but anything may still be missing. */
export type JobFormValues = z.input<typeof jobRequest>;

export const JOB_STEPS = [
  { title: "The job", fields: ["title", "categoryId", "employmentType", "experienceLevel"] },
  { title: "Where", fields: ["workMode", "country", "city"] },
  { title: "Pay and skills", fields: ["salary.min", "salary.max", "salary.period", "skills"] },
  { title: "Description", fields: ["description", "expirationDate"] },
] as const;

export type JobField = (typeof JOB_STEPS)[number]["fields"][number];

/** The step that holds a field, for jumping to the first problem. */
export function stepOf(field: string): number {
  const index = JOB_STEPS.findIndex((step) => (step.fields as readonly string[]).some((name) => field === name || field.startsWith(`${name}.`)));
  return index === -1 ? 0 : index;
}

export function emptyJob(company: CompanyProfile | undefined): JobFormValues {
  return {
    title: "",
    description: "",
    workMode: undefined as unknown as JobFormValues["workMode"],
    employmentType: undefined as unknown as JobFormValues["employmentType"],
    experienceLevel: undefined as unknown as JobFormValues["experienceLevel"],
    categoryId: undefined as unknown as number,
    skills: [],
    salary: { min: undefined as unknown as number, max: undefined as unknown as number, currency: "EUR", period: "MONTH" },
    city: company?.city ?? "",
    country: company?.country ?? "",
    expirationDate: addDays(today(), 30),
  };
}

export function jobValues(job: Job): JobFormValues {
  return {
    title: job.title,
    description: job.description,
    workMode: job.workMode,
    employmentType: job.employmentType,
    experienceLevel: job.experienceLevel,
    categoryId: job.category.id,
    skills: job.skills,
    salary: { ...job.salary },
    city: job.city ?? "",
    country: job.country,
    expirationDate: job.expirationDate,
  };
}

const number = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

/** The job as job seekers would see it, from whatever is filled in so far. */
export function previewJob(values: JobFormValues, company: CompanyProfile, categories: ReferenceItem[], job?: Job): Job {
  const now = new Date().toISOString();
  return {
    id: job?.id ?? 0,
    company: { id: company.id, name: company.name, logoUrl: company.logoUrl },
    title: values.title?.trim() || "Your job title",
    description: values.description?.trim() || "The description you write in step 4 shows up here.",
    // Not chosen yet: the preview says so instead of guessing.
    workMode: values.workMode || ("" as Job["workMode"]),
    employmentType: values.employmentType || ("" as Job["employmentType"]),
    experienceLevel: values.experienceLevel || ("" as Job["experienceLevel"]),
    category: categories.find((item) => item.id === Number(values.categoryId)) ?? { id: 0, name: NOT_CHOSEN },
    skills: values.skills ?? [],
    salary: { min: number(values.salary?.min), max: number(values.salary?.max), currency: "EUR", period: values.salary?.period ?? "MONTH" },
    city: values.city?.trim() || null,
    country: values.country || "",
    status: job?.status ?? "DRAFT",
    expirationDate: values.expirationDate || addDays(today(), 30),
    publishedAt: job?.publishedAt ?? null,
    createdAt: job?.createdAt ?? now,
    updatedAt: now,
  };
}

/** A starting point for the description, in the order job seekers look for things. */
export const DESCRIPTION_TEMPLATE = `## About us
Who you are, in two or three sentences.

## The role
What a normal working day looks like.

## What you bring
- A skill or experience you need
- Another one

## What we offer
- Something that makes this job good
- Another one
`;
