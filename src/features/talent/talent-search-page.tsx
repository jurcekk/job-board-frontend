"use client";

import { ArrowRight, EyeOff, MapPin, Search, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { ProblemNote } from "@/components/shared/problem-note";
import { SkillInput } from "@/components/shared/skill-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useTalentSearch } from "@/features/talent/queries";
import { readTalentSearch, TALENT_PAGE_SIZE, talentHref } from "@/features/talent/search-params";
import { usePageTitle } from "@/hooks/use-page-title";
import type { TalentSearch } from "@/lib/api/endpoints";
import type { TalentSummary } from "@/lib/api/schemas";
import { COUNTRIES } from "@/lib/countries";
import { formatPlace, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TalentSearchPage() {
  const params = useSearchParams();
  const search = readTalentSearch(params);
  const results = useTalentSearch({ ...search, size: TALENT_PAGE_SIZE });
  usePageTitle("Find people");

  return (
    <div className="page-x py-8 lg:py-12">
      <PageHeader title="Find people">
        Job seekers who chose to be found. Invite them to apply to one of your open jobs.
      </PageHeader>
      <Notice tone="info" className="mb-8" title="Names stay private">
        <span className="inline-flex items-start gap-2">
          <EyeOff className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          You see what people can do, where they are and what they did before, not their name, email, phone or CV. You see those when
          they apply.
        </span>
      </Notice>

      <div className="grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <SearchForm key={params.toString()} search={search} />
        <section aria-labelledby="talent-count" className="min-w-0">
          <h2 id="talent-count" aria-live="polite" className="mb-4 text-2xl font-bold">
            {results.data ? plural(results.data.totalElements, "person", "people") : "Searching…"}
          </h2>
          {results.error ? (
            <ProblemNote error={results.error} onRetry={() => void results.refetch()} />
          ) : results.data?.content.length === 0 ? (
            <EmptyState icon={UserRound} title="Nobody matches all of this">
              Try fewer skills, or leave out the city. Every skill you add must be on a person&apos;s profile.
            </EmptyState>
          ) : results.data ? (
            <ul className={cn("grid gap-4 transition-opacity", results.isPlaceholderData && "opacity-60")}>
              {/* People shown when the page opens are just there; people of a new search fade in. */}
              <AnimatePresence initial={false} mode="popLayout">
                {results.data.content.map((person, index) => (
                  <motion.li
                    key={person.publicId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index, 8) * 0.03 }}
                  >
                    <PersonCard person={person} wanted={search.skills ?? []} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : null}
          {results.data && (
            <div className="mt-6">
              <Pagination page={search.page} totalPages={results.data.totalPages} hrefFor={(page) => talentHref({ ...search, page })} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** Starts from the address each time it changes (see the key above), and puts the new search into it. */
function SearchForm({ search }: { search: TalentSearch }) {
  const router = useRouter();
  const [draft, setDraft] = useState<TalentSearch>(search);
  const change = (part: Partial<TalentSearch>) => setDraft((current) => ({ ...current, ...part }));

  return (
    <form
      role="search"
      aria-label="Find people"
      className="grid content-start gap-5 rounded-3xl border bg-card p-5 lg:sticky lg:top-24"
      onSubmit={(event) => {
        event.preventDefault();
        router.push(talentHref({ ...draft, q: draft.q?.trim(), city: draft.city?.trim(), page: 0 }));
      }}
    >
      <Field label="What they do" hint="Words in their headline or about text, like nurse or driver.">
        {(control) => <Input {...control} value={draft.q ?? ""} onChange={(event) => change({ q: event.target.value })} type="search" />}
      </Field>
      <Field label="Skills" hint="They must have all of them.">
        {(control) => <SkillInput {...control} value={draft.skills ?? []} onChange={(skills) => change({ skills })} max={10} />}
      </Field>
      <Field label="Country">
        {(control) => (
          <NativeSelect {...control} value={draft.country ?? ""} onChange={(event) => change({ country: event.target.value || undefined })}>
            <NativeSelectOption value="">Anywhere in the EU</NativeSelectOption>
            {COUNTRIES.map(({ code, name }) => (
              <NativeSelectOption key={code} value={code}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label="City" optional>
        {(control) => <Input {...control} value={draft.city ?? ""} onChange={(event) => change({ city: event.target.value })} />}
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button type="submit">
          <Search aria-hidden="true" />
          Search
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push("/hiring/talent")}>
          Clear
        </Button>
      </div>
    </form>
  );
}

function PersonCard({ person, wanted }: { person: TalentSummary; wanted: string[] }) {
  const place = formatPlace(person.city, person.country);
  const isWanted = (skill: string) => wanted.some((item) => item.toLowerCase() === skill.toLowerCase());
  const skills = [...person.skills].sort((a, b) => Number(isWanted(b)) - Number(isWanted(a)));
  const headline = person.headline ?? "Job seeker";
  return (
    <article aria-label={headline} className="relative rounded-3xl border bg-card p-5 transition-colors hover:border-primary sm:p-6">
      <h3 className="text-xl font-bold">
        <Link href={`/hiring/talent/${person.publicId}`} className="after:absolute after:inset-0 after:rounded-3xl">
          {headline}
        </Link>
      </h3>
      {place && (
        <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="size-5" aria-hidden="true" />
          {place}
        </p>
      )}
      {skills.length > 0 && (
        <ul aria-label="Skills" className="mt-3 flex flex-wrap gap-2">
          {skills.slice(0, 8).map((skill) => (
            <li
              key={skill}
              className={cn("rounded-full px-3 py-0.5 text-sm font-medium", isWanted(skill) ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}
            >
              {skill}
              {isWanted(skill) && <span className="sr-only"> (you searched for this)</span>}
            </li>
          ))}
          {skills.length > 8 && <li className="px-1 py-0.5 text-sm text-muted-foreground">and {skills.length - 8} more</li>}
        </ul>
      )}
      <p className="mt-4 inline-flex items-center gap-1 font-semibold text-primary" aria-hidden="true">
        See the profile
        <ArrowRight className="size-5" />
      </p>
    </article>
  );
}
