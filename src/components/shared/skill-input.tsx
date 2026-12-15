"use client";

import { Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSkillSuggestions } from "@/features/jobs/queries";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

interface SkillInputProps {
  id?: string;
  value: string[];
  onChange: (skills: string[]) => void;
  max?: number;
  placeholder?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

/**
 * Skills as removable chips. Typing suggests skills the site already knows (the browser's own list, so it
 * works with every screen reader); Enter or Add puts it in. Capitals don't matter: "java" and "Java" are one.
 */
export function SkillInput({ id, value, onChange, max = 30, placeholder = "For example: Java", ...aria }: SkillInputProps) {
  const listId = useId();
  const [text, setText] = useState("");
  const typed = useDebouncedValue(text, 250);
  const { data: suggestions = [] } = useSkillSuggestions(typed);
  const full = value.length >= max;

  function add(raw = text) {
    const skill = raw.trim().slice(0, 50);
    if (!skill || full) return;
    if (!value.some((existing) => existing.toLowerCase() === skill.toLowerCase())) onChange([...value, skill]);
    setText("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      add();
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <Input
          id={id}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          list={listId}
          placeholder={full ? `You've added ${max} skills` : placeholder}
          disabled={full}
          maxLength={50}
          autoComplete="off"
          {...aria}
        />
        <Button type="button" variant="outline" onClick={() => add()} disabled={!text.trim() || full}>
          <Plus aria-hidden="true" />
          Add
        </Button>
        <datalist id={listId}>
          {suggestions.map(({ id: skillId, name }) => (
            <option key={skillId} value={name} />
          ))}
        </datalist>
      </div>
      {value.length > 0 && (
        <ul aria-label="Added skills" className="flex flex-wrap gap-2">
          <AnimatePresence initial={false}>
            {value.map((skill) => (
              <motion.li
                key={skill}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.15 }}
              >
                <span className="flex min-h-11 items-center gap-1 rounded-full bg-secondary py-1 pr-1 pl-4 font-medium text-secondary-foreground">
                  {skill}
                  <button
                    type="button"
                    onClick={() => onChange(value.filter((other) => other !== skill))}
                    className="flex size-9 items-center justify-center rounded-full hover:bg-background/60 focus-visible:ring-4 focus-visible:ring-ring/60 focus-visible:outline-none"
                  >
                    <X className="size-4.5" aria-hidden="true" />
                    <span className="sr-only">Remove {skill}</span>
                  </button>
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
