"use client";

import { useEffect, useState } from "react";
import { Field } from "@/components/shared/field";
import { SkillInput } from "@/components/shared/skill-input";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useCategories } from "@/features/jobs/queries";
import type { JobFilters } from "@/features/jobs/search-params";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, SALARY_PERIODS, WORK_MODES, type SalaryPeriod } from "@/lib/api/schemas";
import { COUNTRIES } from "@/lib/countries";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { EMPLOYMENT_TYPE_LABELS, EXPERIENCE_LEVEL_LABELS, SALARY_PERIOD_LABELS, WORK_MODE_LABELS } from "@/lib/labels";

interface FilterFormProps {
  value: JobFilters;
  onChange: (patch: Partial<JobFilters>) => void;
}

/** Every filter of the search. Lists apply at once; typed values once typing pauses. */
export function FilterForm({ value, onChange }: FilterFormProps) {
  const { data: categories = [] } = useCategories();

  return (
    <div className="grid gap-6">
      <Field label="Kind of work">
        {(control) => (
          <NativeSelect
            {...control}
            value={value.categoryId ?? ""}
            onChange={(event) => onChange({ categoryId: Number(event.target.value) || undefined })}
          >
            <NativeSelectOption value="">Any kind</NativeSelectOption>
            {categories.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>

      <Field label="Country">
        {(control) => (
          <NativeSelect {...control} value={value.country ?? ""} onChange={(event) => onChange({ country: event.target.value || undefined })}>
            <NativeSelectOption value="">Anywhere in the EU</NativeSelectOption>
            {COUNTRIES.map(({ code, name }) => (
              <NativeSelectOption key={code} value={code}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>

      <TypedFilter
        label="City"
        value={value.city ?? ""}
        onChange={(city) => onChange({ city: city.trim() || undefined })}
        placeholder="For example: Berlin"
      />

      <Field label="Where you work">
        {(control) => (
          <NativeSelect
            {...control}
            value={value.workMode ?? ""}
            onChange={(event) => onChange({ workMode: (event.target.value || undefined) as JobFilters["workMode"] })}
          >
            <NativeSelectOption value="">Any</NativeSelectOption>
            {WORK_MODES.map((mode) => (
              <NativeSelectOption key={mode} value={mode}>
                {WORK_MODE_LABELS[mode]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>

      <Field label="Hours">
        {(control) => (
          <NativeSelect
            {...control}
            value={value.employmentType ?? ""}
            onChange={(event) => onChange({ employmentType: (event.target.value || undefined) as JobFilters["employmentType"] })}
          >
            <NativeSelectOption value="">Any</NativeSelectOption>
            {EMPLOYMENT_TYPES.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {EMPLOYMENT_TYPE_LABELS[type]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>

      <Field label="Experience">
        {(control) => (
          <NativeSelect
            {...control}
            value={value.experienceLevel ?? ""}
            onChange={(event) => onChange({ experienceLevel: (event.target.value || undefined) as JobFilters["experienceLevel"] })}
          >
            <NativeSelectOption value="">Any</NativeSelectOption>
            {EXPERIENCE_LEVELS.map((level) => (
              <NativeSelectOption key={level} value={level}>
                {EXPERIENCE_LEVEL_LABELS[level]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>

      <MinimumPay
        amount={value.minSalary}
        period={value.salaryPeriod}
        onChange={(minSalary, salaryPeriod) => onChange({ minSalary, salaryPeriod: minSalary ? salaryPeriod : undefined })}
      />

      <Field label="Skills" hint="Jobs that ask for all of them.">
        {(control) => (
          <SkillInput {...control} value={value.skills ?? []} onChange={(skills) => onChange({ skills })} max={10} />
        )}
      </Field>
    </div>
  );
}

/** A text filter that applies once typing pauses, without losing what's being typed. */
function TypedFilter({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  const [text, setText] = useState(value);
  const settled = useDebouncedValue(text, 600);
  // Follow changes from outside, such as "Clear all".
  const [outside, setOutside] = useState(value);
  if (value !== outside) {
    setOutside(value);
    setText(value);
  }
  useEffect(() => {
    if (settled.trim() !== value.trim()) onChange(settled);
    // Only when typing has settled; `value` changing is handled above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled]);

  return (
    <Field label={label}>
      {(control) => (
        <Input {...control} value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} maxLength={100} />
      )}
    </Field>
  );
}

function MinimumPay({
  amount, period, onChange,
}: { amount?: number; period?: SalaryPeriod; onChange: (amount: number | undefined, period: SalaryPeriod) => void }) {
  const [text, setText] = useState(amount ? String(amount) : "");
  const [chosenPeriod, setChosenPeriod] = useState<SalaryPeriod>(period ?? "MONTH");
  const settled = useDebouncedValue(text, 600);
  const [outside, setOutside] = useState(amount);
  if (amount !== outside) {
    setOutside(amount);
    setText(amount ? String(amount) : "");
    if (period) setChosenPeriod(period);
  }
  useEffect(() => {
    const number = Number(settled.replace(/[\s,]/g, ""));
    const next = Number.isFinite(number) && number > 0 ? number : undefined;
    if (next !== amount) onChange(next, chosenPeriod);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled]);

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 font-semibold">Pays at least</legend>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted-foreground">
            €
          </span>
          <Input
            aria-label="Amount in euros"
            inputMode="decimal"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Any"
            className="pl-9"
            maxLength={12}
          />
        </div>
        <NativeSelect
          aria-label="Per"
          value={chosenPeriod}
          onChange={(event) => {
            const next = event.target.value as SalaryPeriod;
            setChosenPeriod(next);
            if (amount) onChange(amount, next);
          }}
        >
          {SALARY_PERIODS.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {SALARY_PERIOD_LABELS[option]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <p className="text-sm text-muted-foreground">Pay is compared per year, so any period works.</p>
    </fieldset>
  );
}
