import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionCardProps {
  title: string;
  /** For links like /me/profile#cv. */
  id?: string;
  text?: ReactNode;
  /** A button beside the title, e.g. "Add". */
  action?: ReactNode;
  danger?: boolean;
  children: ReactNode;
}

/** One part of a page with many parts, like settings or a profile. */
export function SectionCard({ title, id, text, action, danger, children }: SectionCardProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn("scroll-mt-24 rounded-3xl p-5 sm:p-7", danger ? "border-2 border-danger/40" : "border bg-card")}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="text-2xl font-bold">
            {title}
          </h2>
          {text && <div className="mt-1 text-muted-foreground">{text}</div>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}
