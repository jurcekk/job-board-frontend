"use client";

import { useState } from "react";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { today } from "@/lib/dates";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

interface MonthYearInputProps {
  /** "2022-03-01", or "" while not chosen. */
  value: string;
  onChange: (value: string) => void;
  /** Says which date this is, e.g. "Started". */
  label: string;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
}

/**
 * A month and a year, as two plain lists: easier than a calendar for dates years ago, and the same in every
 * browser. The day is always the 1st; only the month is shown anywhere.
 */
export function MonthYearInput({ value, onChange, label, invalid, describedBy, disabled }: MonthYearInputProps) {
  const [year, setYear] = useState(value.slice(0, 4));
  const [month, setMonth] = useState(value.slice(5, 7));
  const thisYear = Number(today().slice(0, 4));
  const years = Array.from({ length: 71 }, (_, index) => String(thisYear - index));

  function change(nextMonth: string, nextYear: string) {
    setMonth(nextMonth);
    setYear(nextYear);
    onChange(nextMonth && nextYear ? `${nextYear}-${nextMonth}-01` : "");
  }

  return (
    <div className="grid grid-cols-[3fr_2fr] gap-2">
      <NativeSelect
        aria-label={`${label}: month`}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        value={month}
        onChange={(event) => change(event.target.value, year)}
      >
        <NativeSelectOption value="">Month</NativeSelectOption>
        {MONTHS.map((name, index) => (
          <NativeSelectOption key={name} value={String(index + 1).padStart(2, "0")}>
            {name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label={`${label}: year`}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        value={year}
        onChange={(event) => change(month, event.target.value)}
      >
        <NativeSelectOption value="">Year</NativeSelectOption>
        {years.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {option}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
