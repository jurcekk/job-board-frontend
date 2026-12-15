"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

interface SegmentedProps<T extends string> {
  /** Says what is being chosen, for screen readers. */
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Two or three choices side by side. Real radio buttons underneath, so arrow keys and screen readers work. */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  const name = useId();
  return (
    // Four choices don't fit side by side on a phone: they go two by two there.
    <fieldset
      className={cn(
        "w-full min-w-0 rounded-2xl border-2 border-input bg-card p-1 sm:flex sm:w-fit",
        options.length > 3 ? "grid grid-cols-2" : "flex",
      )}
    >
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl px-3 py-1.5 text-center leading-tight font-semibold sm:px-4 has-focus-visible:ring-4 has-focus-visible:ring-ring/60"
        >
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.value === value && (
            <motion.span layoutId={name} className="absolute inset-0 rounded-xl bg-primary" aria-hidden="true" />
          )}
          <span className={option.value === value ? "relative text-primary-foreground" : "relative"}>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
