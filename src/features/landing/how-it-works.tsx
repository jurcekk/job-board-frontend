"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { StatusLine } from "@/components/shared/status-line";
import { APPLICATION_STATUS_LABELS } from "@/lib/labels";

const STEPS = [
  { title: "Add your CV once", text: "Upload it as a PDF. We keep it ready for every job you apply to." },
  { title: "Write a few words, or don't", text: "A letter is always optional. You check everything before it's sent." },
  { title: "See what happens next", text: "You can tell when the company has opened your application, and what they decided." },
];

const STATUS_STEPS = [APPLICATION_STATUS_LABELS.APPLIED, APPLICATION_STATUS_LABELS.REVIEWED, APPLICATION_STATUS_LABELS.ACCEPTED];

export function HowItWorks() {
  return (
    <section aria-labelledby="how" className="page-x mt-16 grid grid-cols-1 items-center gap-10 lg:mt-24 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 id="how" className="text-3xl font-bold">
          Applying takes three short steps
        </h2>
        <ol className="mt-7 grid gap-6">
          {STEPS.map(({ title, text }, index) => (
            <li key={title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-marigold font-heading text-xl font-bold text-marigold-foreground"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-1 text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <ExampleApplication />
    </section>
  );
}

/** Walks through the three states once, when scrolled into view. */
function ExampleApplication() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reducedMotion = useReducedMotion();
  const [done, setDone] = useState(1);

  useEffect(() => {
    if (!inView || reducedMotion || done === STATUS_STEPS.length) return;
    const timer = setTimeout(() => setDone(done + 1), 1100);
    return () => clearTimeout(timer);
  }, [inView, reducedMotion, done]);

  return (
    <div ref={ref} className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
      <p className="text-sm text-muted-foreground">Example</p>
      <h3 className="mt-1 text-xl font-bold">Your application as a warehouse worker</h3>
      <div className="mt-7">
        <StatusLine
          label="Example of an application's progress"
          steps={STATUS_STEPS}
          done={reducedMotion ? STATUS_STEPS.length : done}
        />
      </div>
    </div>
  );
}
