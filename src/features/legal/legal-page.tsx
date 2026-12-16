import type { ReactNode } from "react";
import { Notice } from "@/components/shared/notice";
import { isPlaceholder, OPERATOR, OPERATOR_INCOMPLETE } from "@/lib/operator";

/** The frame of the privacy policy, the terms and the imprint: plain text in short sections. */
export function LegalPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <article className="page-x max-w-3xl py-8 lg:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-2 text-muted-foreground">
        Last updated: <Fill value={OPERATOR.lastUpdated} />
      </p>
      {OPERATOR_INCOMPLETE && (
        <Notice tone="warning" title="This page isn't finished" className="mt-6">
          The parts marked “fill in” still wait for the details of whoever runs this site.
        </Notice>
      )}
      <div className="mt-6 text-lg leading-relaxed">{intro}</div>
      <div className="mt-2">{children}</div>
    </article>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="text-2xl font-bold">
        {title}
      </h2>
      <div className="mt-3 grid gap-4 leading-relaxed [&_li]:pl-1 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-6 [&_ul]:marker:text-primary">
        {children}
      </div>
    </section>
  );
}

/** A detail from lib/operator.ts. Highlighted while it's still a placeholder, so nobody misses it. */
export function Fill({ value }: { value: string }) {
  if (!isPlaceholder(value)) return <>{value}</>;
  return <mark className="rounded bg-marigold/40 px-1 font-semibold text-foreground">{value}</mark>;
}

/** An email address from lib/operator.ts, as a link once it's filled in. */
export function Email({ value }: { value: string }) {
  if (isPlaceholder(value)) return <Fill value={value} />;
  return (
    <a href={`mailto:${value}`} className="font-medium text-primary underline underline-offset-4">
      {value}
    </a>
  );
}
