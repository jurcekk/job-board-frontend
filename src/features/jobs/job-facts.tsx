import { Briefcase, Clock, House, MapPin } from "lucide-react";
import type { JobSummary } from "@/lib/api/schemas";
import { formatPlace } from "@/lib/format";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** Where, how and how much: the same three facts in the same order on every job. */
export function JobFacts({ job, className }: { job: JobSummary; className?: string }) {
  const WorkIcon = job.workMode === "ON_SITE" ? Briefcase : House;
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-1.5", className)}>
      <li className="flex items-center gap-1.5">
        <MapPin className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        {formatPlace(job.city, job.country)}
      </li>
      <li className="flex items-center gap-1.5">
        <WorkIcon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        {WORK_MODE_LABELS[job.workMode]}
      </li>
      <li className="flex items-center gap-1.5">
        <Clock className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
      </li>
    </ul>
  );
}
