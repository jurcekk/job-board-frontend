"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterForm } from "@/features/jobs/filter-form";
import { useJobSearch } from "@/features/jobs/queries";
import type { JobFilters } from "@/features/jobs/search-params";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { plural } from "@/lib/format";
import { useFilterDraft } from "@/stores/job-filters";

interface FilterSheetProps {
  filters: JobFilters;
  /** How many filters are on, for the button. */
  count: number;
  onApply: (filters: JobFilters) => void;
}

/** Phones and tablets: all filters on one screen, applied together with "Show N jobs". */
export function FilterSheet({ filters, count, onApply }: FilterSheetProps) {
  const [open, setOpen] = useState(false);
  const { draft, start, change, clear } = useFilterDraft();
  const counted = useDebouncedValue(draft, 300);
  const { data, isFetching } = useJobSearch({ ...counted, size: 1 }, { enabled: open });

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) start(filters);
        setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <Button variant="outline" className="lg:hidden">
          <SlidersHorizontal aria-hidden="true" />
          Filters
          {count > 0 && (
            <span className="flex min-w-7 items-center justify-center rounded-full bg-primary px-2 text-sm text-primary-foreground">
              {count}
              {" "}<span className="sr-only">on</span>
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Choose what matters to you. The list changes when you press the green button.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-5">
          <FilterForm value={draft} onChange={change} />
        </div>
        <SheetFooter className="flex-row">
          <Button variant="ghost" onClick={clear} className="flex-1">
            Clear all
          </Button>
          <Button
            className="flex-[2]"
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
          >
            {data && !isFetching && counted === draft ? `Show ${plural(data.totalElements, "job")}` : "Show jobs"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
