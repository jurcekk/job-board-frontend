/* eslint-disable @next/next/no-img-element -- logos come from the backend (or are data URLs in the demo) */
import { assetUrl } from "@/lib/config";
import type { CompanySummary } from "@/lib/api/schemas";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const TINTS = [
  "bg-secondary text-secondary-foreground",
  "bg-marigold-soft text-warning",
  "bg-info-soft text-info",
  "bg-danger-soft text-danger",
];

/** A company's logo, or its initials on a color that stays the same everywhere. Always next to its name. */
export function CompanyMark({ company, className }: { company: CompanySummary; className?: string }) {
  const logo = assetUrl(company.logoUrl);
  const shape = cn("size-12 shrink-0 overflow-hidden rounded-xl", className);
  if (logo) return <img src={logo} alt="" className={cn(shape, "border bg-white object-contain")} />;
  return (
    <span
      aria-hidden="true"
      className={cn(shape, "flex items-center justify-center font-heading font-bold", TINTS[company.id % TINTS.length])}
    >
      {initials(company.name)}
    </span>
  );
}
