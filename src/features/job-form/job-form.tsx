"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Building2, Eye, House, Laptop, Send, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { Segmented } from "@/components/shared/segmented";
import { SkillInput } from "@/components/shared/skill-input";
import { Steps } from "@/components/shared/steps";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { publishBlockers, usePublishJob, useSaveJob } from "@/features/company/queries";
import { DESCRIPTION_TEMPLATE, JOB_STEPS, jobValues, emptyJob, previewJob, stepOf, type JobFormValues } from "@/features/job-form/values";
import { JobDetails } from "@/features/jobs/job-details";
import { useMediaQuery } from "@/hooks/use-media-query";
import { errorMessage } from "@/lib/api/errors";
import { expirationDateProblem, jobRequest, MAX_DAYS_OPEN, type JobRequest } from "@/lib/api/requests";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, WORK_MODES, type CompanyProfile, type Job, type ReferenceItem } from "@/lib/api/schemas";
import { COUNTRIES } from "@/lib/countries";
import { addDays, formatDay, timeAgo, today } from "@/lib/dates";
import { showServerErrors } from "@/lib/forms";
import { EMPLOYMENT_TYPE_LABELS, EXPERIENCE_LEVEL_LABELS, SALARY_PERIOD_LABELS, WORK_MODE_LABELS } from "@/lib/labels";
import { draftKey, useJobDrafts, type JobDraft } from "@/stores/job-drafts";

const WORK_MODE_ICONS = { ON_SITE: Building2, HYBRID: Laptop, REMOTE: House };
const SERVER_FIELDS = [
  "title", "description", "workMode", "employmentType", "experienceLevel", "categoryId", "skills",
  "salary.min", "salary.max", "salary.period", "city", "country", "expirationDate",
] as const;

interface JobFormProps {
  /** Leave out for a new job. */
  job?: Job;
  company: CompanyProfile;
  categories: ReferenceItem[];
  accountId: number;
}

/**
 * A job in four short steps, with the job as job seekers will see it beside the form (or a button away on small
 * screens). What's typed is kept in the browser until it's saved.
 */
export function JobForm({ job, company, categories, accountId }: JobFormProps) {
  const router = useRouter();
  const key = draftKey(accountId, job?.id);
  const keep = useJobDrafts((state) => state.keep);
  const discard = useJobDrafts((state) => state.discard);
  const [stored] = useState<JobDraft | undefined>(() => useJobDrafts.getState().drafts[key]);
  const original = job ? jobValues(job) : emptyJob(company);
  const [restoredAt, setRestoredAt] = useState<string | null>(stored?.at ?? null);
  const [step, setStep] = useState(stored?.step ?? 0);
  const [problem, setProblem] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const form = useForm<JobFormValues, unknown, JobRequest>({
    resolver: zodResolver(jobRequest),
    defaultValues: stored?.values ?? original,
  });
  const { errors } = form.formState;
  const values = useWatch({ control: form.control }) as JobFormValues;
  const save = useSaveJob();
  const publish = usePublishJob();
  const wide = useMediaQuery("(min-width: 64rem)");

  // Every change is kept, so nothing is lost on a refresh.
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);
  useEffect(() => {
    return form.subscribe({
      formState: { values: true },
      callback: ({ values: latest }) => keep(key, latest as JobFormValues, stepRef.current),
    });
  }, [form, keep, key]);

  function go(next: number) {
    setStep(next);
    if (form.formState.isDirty || restoredAt) keep(key, form.getValues(), next);
    top.current?.scrollIntoView({ block: "start" });
  }

  /** What the schema can only check once everything is filled in. */
  function stepRules(index: number): boolean {
    const current = form.getValues();
    if (index === 1 && current.workMode !== "REMOTE" && !current.city?.trim()) {
      form.setError("city", { message: "Enter the city where the work happens." }, { shouldFocus: true });
      return false;
    }
    if (index === 2 && Number(current.salary.max) < Number(current.salary.min)) {
      form.setError("salary.max", { message: "The highest pay can't be lower than the lowest pay." }, { shouldFocus: true });
      return false;
    }
    if (index === 3) return dateRule(current.expirationDate);
    return true;
  }

  /** New dates must be tomorrow or later; an old date may stay while editing other things. */
  function dateRule(date: string): boolean {
    const problem = job && date === job.expirationDate ? null : expirationDateProblem(date);
    if (problem) form.setError("expirationDate", { message: problem }, { shouldFocus: true });
    return !problem;
  }

  async function next() {
    const valid = await form.trigger(JOB_STEPS[step].fields as unknown as FieldPath<JobFormValues>[], { shouldFocus: true });
    if (valid && stepRules(step)) go(step + 1);
  }

  const blockers = publishBlockers(company);
  const live = job?.status === "PUBLISHED";

  const submit = (andPublish: boolean) =>
    form.handleSubmit(
      async (body) => {
        setProblem(null);
        if (!dateRule(body.expirationDate)) return;
        let saved: Job;
        try {
          saved = await save.mutateAsync({ id: job?.id, body });
        } catch (error) {
          const general = showServerErrors(error, form.setError, SERVER_FIELDS);
          setProblem(general);
          const first = SERVER_FIELDS.find((name) => form.getFieldState(name).error);
          if (first) setStep(stepOf(first));
          return;
        }
        discard(key);
        if (andPublish && saved.status !== "PUBLISHED") {
          try {
            await publish.mutateAsync(saved.id);
            toast.success(job?.status === "CLOSED" ? "The job is open again." : "The job is published. Job seekers can find it now.");
          } catch (error) {
            toast.error(`The job is saved as a draft, but not published. ${errorMessage(error)}`, { duration: 10_000 });
          }
        } else {
          toast.success(job ? "Your changes are saved." : "The job is saved as a draft. Only you can see it.");
        }
        router.push("/hiring/jobs");
      },
      (invalid) => {
        const first = Object.keys(invalid)[0];
        if (first) setStep(stepOf(first));
      },
    );

  const busy = save.isPending || publish.isPending;
  const preview = <JobDetails job={previewJob(values, company, categories, job)} variant="preview" />;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
      <div ref={top} className="grid scroll-mt-24 content-start gap-6">
        {restoredAt && (
          <Notice tone="info" title={`We kept what you typed ${timeAgo(restoredAt)}`}>
            <button
              type="button"
              className="min-h-11 font-semibold text-primary underline underline-offset-4"
              onClick={() => {
                discard(key);
                form.reset(original);
                setRestoredAt(null);
                setStep(0);
              }}
            >
              {job ? "Throw the changes away" : "Start over with an empty form"}
            </button>
          </Notice>
        )}
        <Steps steps={JOB_STEPS.map(({ title }) => title)} current={step} label="Steps of the job form" />

        <form noValidate onSubmit={(event) => event.preventDefault()} className="grid gap-6">
          <motion.fieldset
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25 }}
            className="grid min-w-0 gap-5 rounded-3xl border bg-card p-5 sm:p-7"
          >
            <legend className="sr-only">{JOB_STEPS[step].title}</legend>
            <h2 className="text-2xl font-bold">{JOB_STEPS[step].title}</h2>

            {step === 0 && (
              <>
                <Field label="Job title" hint="The words people search for, like Nurse or Truck driver." error={errors.title?.message}>
                  {(control) => <Input {...control} {...form.register("title")} maxLength={150} />}
                </Field>
                <Field label="Kind of work" error={errors.categoryId?.message}>
                  {(control) => (
                    <NativeSelect {...control} {...form.register("categoryId", { setValueAs: (value) => (value === "" || value === undefined ? undefined : Number(value)) })}>
                      <NativeSelectOption value="">Choose one</NativeSelectOption>
                      {categories.map((item) => (
                        <NativeSelectOption key={item.id} value={item.id}>
                          {item.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  )}
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Hours and contract" error={errors.employmentType?.message}>
                    {(control) => (
                      <NativeSelect {...control} {...form.register("employmentType")}>
                        <NativeSelectOption value="">Choose one</NativeSelectOption>
                        {EMPLOYMENT_TYPES.map((value) => (
                          <NativeSelectOption key={value} value={value}>
                            {EMPLOYMENT_TYPE_LABELS[value]}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                  <Field label="Experience needed" error={errors.experienceLevel?.message}>
                    {(control) => (
                      <NativeSelect {...control} {...form.register("experienceLevel")}>
                        <NativeSelectOption value="">Choose one</NativeSelectOption>
                        {EXPERIENCE_LEVELS.map((value) => (
                          <NativeSelectOption key={value} value={value}>
                            {EXPERIENCE_LEVEL_LABELS[value]}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <Controller
                  control={form.control}
                  name="workMode"
                  render={({ field, fieldState }) => (
                    <fieldset className="grid gap-2">
                      <legend className="mb-2 font-semibold">Where the work happens</legend>
                      <RadioGroup
                        value={field.value ?? ""}
                        onValueChange={(value) => {
                          field.onChange(value);
                          // From home, no city is needed: an earlier "enter the city" no longer applies.
                          if (value === "REMOTE") form.clearErrors("city");
                        }}
                        aria-invalid={fieldState.error ? true : undefined}
                        className="grid gap-3 sm:grid-cols-3"
                      >
                        {WORK_MODES.map((value) => {
                          const Icon = WORK_MODE_ICONS[value];
                          return (
                            <label
                              key={value}
                              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-input px-4 py-3 font-semibold has-data-checked:border-primary has-data-checked:bg-secondary"
                            >
                              <RadioGroupItem value={value} />
                              <Icon className="size-5 shrink-0" aria-hidden="true" />
                              {WORK_MODE_LABELS[value]}
                            </label>
                          );
                        })}
                      </RadioGroup>
                      {fieldState.error && <p className="font-medium text-danger">{fieldState.error.message}</p>}
                    </fieldset>
                  )}
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Country" error={errors.country?.message}>
                    {(control) => (
                      <NativeSelect {...control} {...form.register("country")}>
                        <NativeSelectOption value="">Choose one</NativeSelectOption>
                        {COUNTRIES.map(({ code, name }) => (
                          <NativeSelectOption key={code} value={code}>
                            {name}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                  <Field
                    label="City"
                    optional={values.workMode === "REMOTE"}
                    hint={values.workMode === "REMOTE" ? "Not needed when the work is from home." : undefined}
                    error={errors.city?.message}
                  >
                    {(control) => <Input {...control} {...form.register("city")} />}
                  </Field>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <fieldset className="grid gap-4">
                  <legend className="mb-1 font-semibold">Pay before tax, in euros</legend>
                  <p className="-mt-2 text-sm text-muted-foreground">
                    Jobs that show the pay get more applications. For a fixed pay, enter the same amount twice.
                  </p>
                  <Controller
                    control={form.control}
                    name="salary.period"
                    render={({ field }) => (
                      <Segmented
                        label="Pay per"
                        value={field.value ?? "MONTH"}
                        onChange={field.onChange}
                        options={(["HOUR", "MONTH", "YEAR"] as const).map((value) => ({ value, label: SALARY_PERIOD_LABELS[value] }))}
                      />
                    )}
                  />
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Lowest" error={errors.salary?.min?.message}>
                      {(control) => <Money control={control} register={form.register("salary.min", { valueAsNumber: true })} />}
                    </Field>
                    <Field label="Highest" error={errors.salary?.max?.message}>
                      {(control) => <Money control={control} register={form.register("salary.max", { valueAsNumber: true })} />}
                    </Field>
                  </div>
                </fieldset>
                <Controller
                  control={form.control}
                  name="skills"
                  render={({ field, fieldState }) => (
                    <Field label="Skills you ask for" optional hint="Up to 20. People who have them find this job first." error={fieldState.error?.message}>
                      {(control) => <SkillInput {...control} value={field.value ?? []} onChange={field.onChange} max={20} />}
                    </Field>
                  )}
                />
              </>
            )}

            {step === 3 && (
              <>
                <Field
                  label="About the job"
                  hint="What the work is, who you're looking for and what you offer."
                  error={errors.description?.message}
                >
                  {(control) => <Textarea {...control} {...form.register("description")} rows={14} maxLength={20_000} />}
                </Field>
                <div className="-mt-2 flex flex-wrap items-center gap-3">
                  {!values.description?.trim() && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => form.setValue("description", DESCRIPTION_TEMPLATE, { shouldDirty: true, shouldValidate: false })}
                    >
                      <Sparkles aria-hidden="true" />
                      Start from an example
                    </Button>
                  )}
                  <details className="text-sm">
                    <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-primary">How to format the text</summary>
                    <ul className="mt-1 grid gap-1 text-muted-foreground">
                      <li>
                        <code>## The role</code> makes a heading
                      </li>
                      <li>
                        <code>- Flexible hours</code> makes a list
                      </li>
                      <li>
                        <code>**important**</code> makes <strong>bold</strong> text
                      </li>
                    </ul>
                  </details>
                </div>
                <Field
                  label="Last day to apply"
                  hint={`Between tomorrow and ${formatDay(addDays(today(), MAX_DAYS_OPEN))}, at most ${MAX_DAYS_OPEN} days from today.`}
                  error={errors.expirationDate?.message}
                  className="sm:max-w-xs"
                >
                  {(control) => (
                    <Input
                      {...control}
                      {...form.register("expirationDate")}
                      type="date"
                      min={addDays(today(), 1)}
                      max={addDays(today(), MAX_DAYS_OPEN)}
                    />
                  )}
                </Field>
                {job && job.expirationDate < today() && (
                  <Notice tone="warning">The last day to apply has passed. Choose a new date to open the job again.</Notice>
                )}
                {!live && blockers.length > 0 && (
                  <Notice tone="warning" title="Before you can publish">
                    Add {blockers.join(" and ")} to{" "}
                    <Link href="/hiring/profile" className="font-semibold text-primary underline underline-offset-4">
                      your company profile
                    </Link>
                    . You can save the job as a draft now.
                  </Notice>
                )}
              </>
            )}
          </motion.fieldset>

          {problem && (
            <Notice tone="danger" role="alert">
              {problem}
            </Notice>
          )}

          <div className="flex flex-wrap-reverse items-center justify-between gap-3">
            {step > 0 ? (
              <Button type="button" variant="outline" size="lg" onClick={() => go(step - 1)}>
                <ArrowLeft aria-hidden="true" />
                Back
              </Button>
            ) : (
              <Button asChild variant="ghost" size="lg">
                <Link href="/hiring/jobs">Cancel</Link>
              </Button>
            )}
            <div className="flex flex-wrap gap-3">
              {!wide && <PreviewButton>{preview}</PreviewButton>}
              {step < JOB_STEPS.length - 1 ? (
                <Button type="button" size="lg" onClick={() => void next()}>
                  Next
                  <ArrowRight aria-hidden="true" />
                </Button>
              ) : live ? (
                <Button type="button" size="lg" onClick={() => void submit(false)()} disabled={busy}>
                  {busy ? "Saving…" : "Save changes"}
                </Button>
              ) : (
                <>
                  <Button type="button" size="lg" variant="outline" onClick={() => void submit(false)()} disabled={busy}>
                    {job ? "Save changes" : "Save as a draft"}
                  </Button>
                  <Button type="button" size="lg" variant="marigold" onClick={() => void submit(true)()} disabled={busy || blockers.length > 0}>
                    <Send aria-hidden="true" />
                    {busy ? "Saving…" : job?.status === "CLOSED" ? "Save and open again" : job ? "Save and publish" : "Publish now"}
                  </Button>
                </>
              )}
            </div>
          </div>
          {step === JOB_STEPS.length - 1 && !live && (
            <p className="text-sm text-muted-foreground">A draft is only visible to you. You can publish it later from your jobs.</p>
          )}
        </form>
      </div>

      {wide && (
        <aside aria-label="Preview" className="sticky top-24 max-h-[calc(100dvh-7rem)] self-start overflow-y-auto rounded-3xl border bg-card p-6">
          <p className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            <Eye className="size-5" aria-hidden="true" />
            How job seekers will see it
          </p>
          {preview}
        </aside>
      )}
    </div>
  );
}

function Money({
  control,
  register,
}: {
  control: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean };
  register: ReturnType<ReturnType<typeof useForm<JobFormValues>>["register"]>;
}) {
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-semibold text-muted-foreground">
        €
      </span>
      <Input {...control} {...register} type="number" inputMode="decimal" min={0} step="0.01" className="pl-9" />
    </div>
  );
}

function PreviewButton({ children }: { children: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="lg">
          <Eye aria-hidden="true" />
          Preview
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preview</DialogTitle>
          <DialogDescription>How job seekers will see the job.</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
