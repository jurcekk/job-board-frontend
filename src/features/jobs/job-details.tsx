import { CalendarClock, CalendarDays, GraduationCap, Shapes } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CompanyMark } from "@/components/shared/company-mark";
import { Markdown } from "@/components/shared/markdown";
import { Badge } from "@/components/ui/badge";
import { JobFacts, NOT_CHOSEN } from "@/features/jobs/job-facts";
import type { Job } from "@/lib/api/schemas";
import { closesIn, formatDay, marketDay, timeAgo } from "@/lib/dates";
import { formatPeriodOfPay, formatSalaryRange } from "@/lib/format";
import { EXPERIENCE_LEVEL_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

interface JobDetailsProps {
  job: Job;
  /** "page": the job's own page with an h1. "preview": beside the search results. */
  variant?: "page" | "preview";
  /** Apply and save, placed right under the pay. */
  actions?: ReactNode;
}

/** Everything about a job, in the order people decide: what, how much, where, then the details. */
export function JobDetails({ job, variant = "page", actions }: JobDetailsProps) {
  const Title = variant === "page" ? "h1" : "h2";
  const Section = variant === "page" ? "h2" : "h3";

  return (
    <article className="@container">
      <div className="flex items-start gap-4">
        <CompanyMark company={job.company} className={variant === "page" ? "size-16 text-xl" : undefined} />
        <div className="min-w-0">
          <Title className={cn("font-extrabold tracking-tight", variant === "page" ? "text-3xl sm:text-4xl" : "text-2xl")}>
            {job.title}
          </Title>
          <Link href={`/companies/${job.company.id}`} className="mt-1 inline-flex min-h-11 items-center text-lg font-medium text-primary underline underline-offset-4">
            {job.company.name}
          </Link>
        </div>
      </div>

      <div className="mt-5 rounded-2xl bg-secondary p-5 text-secondary-foreground">
        <p className="text-sm font-semibold">Pay</p>
        <p className="font-heading text-3xl leading-tight font-bold">
          <span className="whitespace-nowrap">{formatSalaryRange(job.salary)}</span>{" "}
          <span className="text-lg font-medium whitespace-nowrap">{formatPeriodOfPay(job.salary.period)}</span>
        </p>
        <JobFacts job={job} className="mt-3 text-foreground" />
      </div>

      {actions && <div className="mt-5">{actions}</div>}

      <dl className="mt-6 grid gap-x-6 gap-y-4 @lg:grid-cols-2">
        <Fact icon={GraduationCap} term="Experience">
          {EXPERIENCE_LEVEL_LABELS[job.experienceLevel] ?? NOT_CHOSEN}
        </Fact>
        <Fact icon={Shapes} term="Kind of work">
          <Link href={`/jobs?categoryId=${job.category.id}`} className="underline underline-offset-4">
            {job.category.name}
          </Link>
        </Fact>
        {job.publishedAt && (
          <Fact icon={CalendarDays} term="Posted">
            {formatDay(marketDay(job.publishedAt))} ({timeAgo(job.publishedAt)})
          </Fact>
        )}
        <Fact icon={CalendarClock} term="Applications close">
          {formatDay(job.expirationDate)} ({closesIn(job.expirationDate).replace(/^Closes /, "").replace(/^Closed on .*/, "closed")})
        </Fact>
      </dl>

      {job.skills.length > 0 && (
        <section className="mt-8">
          <Section className="text-2xl font-bold">Skills they ask for</Section>
          <ul className="mt-3 flex flex-wrap gap-2">
            {job.skills.map((skill) => (
              <li key={skill}>
                <Badge variant="secondary" className="text-base">
                  {skill}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <Section className="mb-3 text-2xl font-bold">About the job</Section>
        <Markdown>{job.description}</Markdown>
      </section>
    </article>
  );
}

function Fact({ icon: Icon, term, children }: { icon: typeof Shapes; term: string; children: ReactNode }) {
  return (
    // A <dl> may only hold <dt>/<dd> pairs, optionally in one <div>, so the icon sits inside the <dt>.
    <div className="relative pl-9">
      <dt className="text-sm font-semibold text-muted-foreground">
        <Icon className="absolute top-0.5 left-0 size-6 text-primary" aria-hidden="true" />
        {term}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}
