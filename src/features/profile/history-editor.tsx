"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { Controller, useForm, type Control, type FieldValues, type Path } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Field, FieldError } from "@/components/shared/field";
import { MonthYearInput } from "@/components/shared/month-year-input";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteEducation, useDeleteExperience, useSaveEducation, useSaveExperience } from "@/features/me/queries";
import { errorMessage } from "@/lib/api/errors";
import { educationRequest, experienceRequest } from "@/lib/api/requests";
import type { Education, Experience } from "@/lib/api/schemas";
import { formatPeriod } from "@/lib/dates";
import { showServerErrors } from "@/lib/forms";

type Editing<T> = { row: T | null } | null;

// ---- Work experience -------------------------------------------------------------------------------------

export function ExperienceEditor({ rows }: { rows: Experience[] }) {
  const [editing, setEditing] = useState<Editing<Experience>>(null);
  const remove = useDeleteExperience();
  return (
    <>
      <HistoryList
        rows={rows}
        icon={Briefcase}
        empty={{ title: "No work experience yet", text: "Add the jobs you've had. Short jobs and volunteering count too." }}
        describe={(row) => ({ title: row.jobTitle, place: row.companyName, period: formatPeriod(row.startDate, row.endDate), text: row.description })}
        onEdit={(row) => setEditing({ row })}
        onDelete={(row) => remove.mutateAsync(row.id).then(() => toast.success("The job is deleted from your profile."), (error) => {
          toast.error(errorMessage(error));
          throw error;
        })}
        addLabel="Add a job"
        onAdd={() => setEditing({ row: null })}
      />
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>{editing && <ExperienceForm row={editing.row} onDone={() => setEditing(null)} />}</DialogContent>
      </Dialog>
    </>
  );
}

function ExperienceForm({ row, onDone }: { row: Experience | null; onDone: () => void }) {
  const form = useForm({
    resolver: zodResolver(experienceRequest),
    defaultValues: {
      jobTitle: row?.jobTitle ?? "",
      companyName: row?.companyName ?? "",
      startDate: row?.startDate ?? "",
      endDate: row?.endDate ?? "",
      description: row?.description ?? "",
    },
  });
  const save = useSaveExperience();
  const [problem, setProblem] = useState<string | null>(null);
  const { errors } = form.formState;

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((body) => {
        setProblem(null);
        save.mutate(
          { id: row?.id, body },
          {
            onSuccess: () => {
              toast.success(row ? "Your changes are saved." : "The job is added to your profile.");
              onDone();
            },
            onError: (error) =>
              setProblem(showServerErrors(error, form.setError, ["jobTitle", "companyName", "startDate", "endDate", "description"])),
          },
        );
      })}
    >
      <DialogHeader>
        <DialogTitle>{row ? "Change this job" : "Add a job"}</DialogTitle>
        <DialogDescription>Companies see this, but not your name, unless you apply to them.</DialogDescription>
      </DialogHeader>
      {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
      <Field label="Job title" error={errors.jobTitle?.message}>
        {(control) => <Input {...control} {...form.register("jobTitle")} />}
      </Field>
      <Field label="Company" error={errors.companyName?.message}>
        {(control) => <Input {...control} {...form.register("companyName")} />}
      </Field>
      <Dates control={form.control} start="startDate" end="endDate" startError={errors.startDate?.message} endError={errors.endDate?.message} stillHere="I still work here" />
      <Field label="What you did" optional error={errors.description?.message}>
        {(control) => <Textarea {...control} {...form.register("description")} rows={4} maxLength={2000} />}
      </Field>
      <FormButtons busy={save.isPending} onCancel={onDone} />
    </form>
  );
}

// ---- Education -------------------------------------------------------------------------------------------

export function EducationEditor({ rows }: { rows: Education[] }) {
  const [editing, setEditing] = useState<Editing<Education>>(null);
  const remove = useDeleteEducation();
  return (
    <>
      <HistoryList
        rows={rows}
        icon={GraduationCap}
        empty={{ title: "No education yet", text: "Add schools, courses and training." }}
        describe={(row) => ({
          title: row.school,
          place: [row.degree, row.fieldOfStudy].filter(Boolean).join(", ") || null,
          period: formatPeriod(row.startDate, row.endDate),
          text: null,
        })}
        onEdit={(row) => setEditing({ row })}
        onDelete={(row) => remove.mutateAsync(row.id).then(() => toast.success("The school is deleted from your profile."), (error) => {
          toast.error(errorMessage(error));
          throw error;
        })}
        addLabel="Add a school"
        onAdd={() => setEditing({ row: null })}
      />
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>{editing && <EducationForm row={editing.row} onDone={() => setEditing(null)} />}</DialogContent>
      </Dialog>
    </>
  );
}

function EducationForm({ row, onDone }: { row: Education | null; onDone: () => void }) {
  const form = useForm({
    resolver: zodResolver(educationRequest),
    defaultValues: {
      school: row?.school ?? "",
      degree: row?.degree ?? "",
      fieldOfStudy: row?.fieldOfStudy ?? "",
      startDate: row?.startDate ?? "",
      endDate: row?.endDate ?? "",
    },
  });
  const save = useSaveEducation();
  const [problem, setProblem] = useState<string | null>(null);
  const { errors } = form.formState;

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((body) => {
        setProblem(null);
        save.mutate(
          { id: row?.id, body },
          {
            onSuccess: () => {
              toast.success(row ? "Your changes are saved." : "The school is added to your profile.");
              onDone();
            },
            onError: (error) =>
              setProblem(showServerErrors(error, form.setError, ["school", "degree", "fieldOfStudy", "startDate", "endDate"])),
          },
        );
      })}
    >
      <DialogHeader>
        <DialogTitle>{row ? "Change this school" : "Add a school"}</DialogTitle>
        <DialogDescription>A school, university, course or training.</DialogDescription>
      </DialogHeader>
      {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
      <Field label="School or course" error={errors.school?.message}>
        {(control) => <Input {...control} {...form.register("school")} />}
      </Field>
      <Field label="Degree or certificate" hint="For example: Bachelor's degree" optional error={errors.degree?.message}>
        {(control) => <Input {...control} {...form.register("degree")} />}
      </Field>
      <Field label="Subject" hint="For example: Nursing" optional error={errors.fieldOfStudy?.message}>
        {(control) => <Input {...control} {...form.register("fieldOfStudy")} />}
      </Field>
      <Dates control={form.control} start="startDate" end="endDate" startError={errors.startDate?.message} endError={errors.endDate?.message} stillHere="I'm still studying here" />
      <FormButtons busy={save.isPending} onCancel={onDone} />
    </form>
  );
}

// ---- Shared parts ----------------------------------------------------------------------------------------

interface DatesProps<T extends FieldValues> {
  control: Control<T>;
  start: Path<T>;
  end: Path<T>;
  startError?: string;
  endError?: string;
  stillHere: string;
}

/** Started and ended, each a month and a year, and a tick box for "still here", which needs no end. */
function Dates<T extends FieldValues>({ control, start, end, startError, endError, stillHere }: DatesProps<T>) {
  return (
    <div className="grid gap-4 rounded-2xl border p-4">
      <Controller
        control={control}
        name={start}
        render={({ field }) => <DateField label="Started" value={field.value ?? ""} onChange={field.onChange} error={startError} />}
      />
      <Controller
        control={control}
        name={end}
        render={({ field }) => (
          <EndDate value={field.value ?? ""} onChange={field.onChange} error={endError} stillHere={stillHere} />
        )}
      />
    </div>
  );
}

function DateField({ label, value, onChange, error }: { label: string; value: string; onChange: (value: string) => void; error?: string }) {
  const id = useId();
  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-2 font-semibold">{label}</legend>
      <MonthYearInput label={label} value={value} onChange={onChange} invalid={Boolean(error)} describedBy={error ? `${id}-error` : undefined} />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  );
}

function EndDate({ value, onChange, error, stillHere }: { value: string; onChange: (value: string) => void; error?: string; stillHere: string }) {
  // The form opens fresh each time, so the saved value tells whether this is still going on.
  const [ongoing, setOngoing] = useState(value === "");
  return (
    <div className="grid gap-3">
      <Label className="flex min-h-11 cursor-pointer items-center gap-3 font-normal">
        <Checkbox
          checked={ongoing}
          onCheckedChange={(checked) => {
            setOngoing(checked === true);
            if (checked === true) onChange("");
          }}
        />
        {stillHere}
      </Label>
      {!ongoing && <DateField label="Ended" value={value} onChange={onChange} error={error} />}
    </div>
  );
}

function FormButtons({ busy, onCancel }: { busy: boolean; onCancel: () => void }) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save"}
      </Button>
    </DialogFooter>
  );
}

interface Described {
  title: string;
  place: string | null;
  period: string;
  text: string | null;
}

function HistoryList<T extends { id: number }>({
  rows,
  icon: Icon,
  empty,
  describe,
  onEdit,
  onDelete,
  addLabel,
  onAdd,
}: {
  rows: T[];
  icon: typeof Briefcase;
  empty: { title: string; text: string };
  describe: (row: T) => Described;
  onEdit: (row: T) => void;
  onDelete: (row: T) => Promise<unknown>;
  addLabel: string;
  onAdd: () => void;
}) {
  const addButton = (
    <Button variant="outline" onClick={onAdd}>
      <Plus aria-hidden="true" />
      {addLabel}
    </Button>
  );
  if (rows.length === 0) {
    return (
      <EmptyState icon={Icon} title={empty.title} action={addButton} className="py-8">
        {empty.text}
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-4">
      <ul className="grid gap-3">
        <AnimatePresence initial={false}>
          {rows.map((row) => {
            const { title, place, period, text } = describe(row);
            return (
              <motion.li
                key={row.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-wrap gap-3 rounded-2xl border bg-background p-4"
              >
                <Icon className="mt-1 size-6 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1 basis-48">
                  <h3 className="font-bold">{title}</h3>
                  {place && <p>{place}</p>}
                  <p className="text-sm text-muted-foreground">{period}</p>
                  {text && <p className="mt-2 whitespace-pre-line">{text}</p>}
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit(row)} aria-label={`Change ${title}`}>
                    <Pencil aria-hidden="true" />
                    Change
                  </Button>
                  <ConfirmButton
                    variant="ghost"
                    aria-label={`Delete ${title}`}
                    title={`Delete “${title}”?`}
                    description="It's taken off your profile. You can add it again later."
                    confirm="Yes, delete it"
                    busyLabel="Deleting…"
                    onConfirm={() => onDelete(row)}
                  >
                    <Trash2 aria-hidden="true" />
                    Delete
                  </ConfirmButton>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      <div>{addButton}</div>
    </div>
  );
}
