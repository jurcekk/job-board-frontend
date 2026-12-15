import type { ReactNode } from "react";

/** The frame of every account page: a short title, one sentence, the form. */
export function AuthCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-lg">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      {intro && <div className="mt-3 text-lg text-muted-foreground">{intro}</div>}
      <div className="mt-7 rounded-3xl border bg-card p-5 shadow-sm sm:p-8">{children}</div>
    </div>
  );
}
