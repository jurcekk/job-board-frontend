import type { ReactNode } from "react";

/** The page's title, a sentence about it, and its main action. */
export function PageHeader({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-lg text-muted-foreground">{children}</div>}
      </div>
      {action}
    </header>
  );
}
