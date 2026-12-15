"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { queryString } from "@/lib/api/client";
import { COUNTRIES } from "@/lib/countries";
import { EMPLOYMENT_TYPE_LABELS, EXPERIENCE_LEVEL_LABELS, WORK_MODE_LABELS } from "@/lib/labels";

const SHORTCUTS = [
  { href: "/jobs?workMode=REMOTE", label: WORK_MODE_LABELS.REMOTE },
  { href: "/jobs?employmentType=PART_TIME", label: EMPLOYMENT_TYPE_LABELS.PART_TIME },
  { href: "/jobs?experienceLevel=ENTRY", label: EXPERIENCE_LEVEL_LABELS.ENTRY },
];

/** Two questions that lead to the search page; everything else can be narrowed down there. */
export function QuickSearch() {
  const router = useRouter();

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    router.push(`/jobs${queryString({ q: String(form.get("q")).trim(), country: String(form.get("country")) })}`);
  }

  return (
    <div>
      {/* action and method: searching works even before the page's JavaScript has loaded. */}
      <form
        role="search"
        action="/jobs"
        method="get"
        onSubmit={search}
        className="grid gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-2 sm:p-5"
      >
        <div className="grid gap-2">
          <Label htmlFor="quick-q">What work?</Label>
          <Input id="quick-q" name="q" type="search" placeholder="For example: nurse" maxLength={100} autoComplete="off" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="quick-country">Where?</Label>
          <NativeSelect id="quick-country" name="country" defaultValue="">
            <NativeSelectOption value="">Anywhere in the EU</NativeSelectOption>
            {COUNTRIES.map(({ code, name }) => (
              <NativeSelectOption key={code} value={code}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit" size="lg" className="sm:col-span-2">
          <Search aria-hidden="true" />
          Find jobs
        </Button>
      </form>
      <ul aria-label="Quick searches" className="mt-3 flex flex-wrap gap-x-5">
        {SHORTCUTS.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-11 items-center font-medium text-primary underline decoration-2 underline-offset-4 hover:decoration-4"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
