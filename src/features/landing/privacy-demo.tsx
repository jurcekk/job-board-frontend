"use client";

import { EyeOff, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Segmented } from "@/components/shared/segmented";
import { Badge } from "@/components/ui/badge";

type Moment = "before" | "after";

const MOMENTS: { value: Moment; label: string }[] = [
  { value: "before", label: "Before you apply" },
  { value: "after", label: "After you apply" },
];

/** Shows the same profile through a company's eyes, before and after applying. */
export function PrivacyDemo() {
  const [moment, setMoment] = useState<Moment>("before");
  const known = moment === "after";

  return (
    <section aria-labelledby="privacy" className="mt-16 bg-secondary py-16 text-secondary-foreground lg:mt-24 lg:py-20">
      <div className="page-x grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="privacy" className="text-3xl font-bold">
            You decide who knows your name
          </h2>
          <p className="mt-4 text-lg">
            Make your profile public and companies can find your skills and experience, but not who you are. They can
            invite you to a job. Only when you apply do they see your name, contact details and CV.
          </p>
          <div className="mt-7">
            <Segmented label="What a company sees" options={MOMENTS} value={moment} onChange={setMoment} />
          </div>
        </div>

        <div aria-live="polite" className="rounded-3xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
          <p className="text-sm text-muted-foreground">Example: what a company sees</p>
          <div className="mt-4 flex items-center gap-4">
            <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-marigold text-marigold-foreground">
              <Swap id={moment}>
                {known ? (
                  <span className="font-heading text-2xl font-bold">AN</span>
                ) : (
                  <UserRound className="size-8" aria-hidden="true" />
                )}
              </Swap>
            </span>
            <div>
              <Swap id={moment}>
                <p className="font-heading text-2xl leading-tight font-bold">{known ? "Anna Novak" : "Name hidden"}</p>
              </Swap>
              <p>Backend developer</p>
            </div>
          </div>
          <dl className="mt-6 grid gap-3">
            <Line icon={MapPin} name="Lives in">
              Ljubljana, Slovenia
            </Line>
            <Line icon={Mail} name="Email" hidden={!known}>
              anna@jobseeker.example
            </Line>
            <Line icon={Phone} name="Phone" hidden={!known}>
              +386 1 234 5678
            </Line>
          </dl>
          <ul aria-label="Skills" className="mt-6 flex flex-wrap gap-2">
            {["Java", "Spring Boot", "SQL"].map((skill) => (
              <li key={skill}>
                <Badge variant="secondary">{skill}</Badge>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Line({
  icon: Icon, name, hidden = false, children,
}: { icon: typeof Mail; name: string; hidden?: boolean; children: string }) {
  return (
    <div className="flex items-center gap-3">
      <dt className="flex w-24 shrink-0 items-center gap-2 text-muted-foreground sm:w-28">
        <Icon className="size-5" aria-hidden="true" />
        {name}
      </dt>
      <dd className="min-w-0 wrap-anywhere">
        <Swap id={String(hidden)}>
          {hidden ? (
            <span className="flex items-center gap-2 rounded-lg bg-muted px-3 py-1 text-muted-foreground">
              <EyeOff className="size-4" aria-hidden="true" />
              Hidden
            </span>
          ) : (
            children
          )}
        </Swap>
      </dd>
    </div>
  );
}

/** Fades from one content to the next whenever `id` changes. */
function Swap({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18 }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
