import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Where you are in a form of several steps: "Step 2 of 3: A few words". */
export function Steps({ steps, current, label }: { steps: string[]; current: number; label: string }) {
  return (
    <nav aria-label={label}>
      <p className="mb-3 font-semibold text-muted-foreground">
        Step {current + 1} of {steps.length}
      </p>
      <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((step, index) => {
          const done = index < current;
          const here = index === current;
          return (
            <li key={step} aria-current={here ? "step" : undefined} className="grid gap-2">
              <span className={cn("h-2 rounded-full transition-colors duration-300", done || here ? "bg-primary" : "bg-border")} />
              <span className={cn("flex items-start gap-1 text-sm leading-tight", here ? "font-bold" : "text-muted-foreground")}>
                {done && <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />}
                {step}
                {done && <span className="sr-only">(done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
