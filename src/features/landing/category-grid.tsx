"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { ProblemNote } from "@/components/shared/problem-note";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryIcon } from "@/features/jobs/category-icons";
import { useCategories } from "@/features/jobs/queries";

const FIRST = 8;

export function CategoryGrid() {
  const { data, error, isPending, refetch } = useCategories();
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? data : data?.slice(0, FIRST);

  return (
    <section aria-labelledby="categories" className="page-x mt-16 lg:mt-24">
      <h2 id="categories" className="text-3xl font-bold">
        Pick a kind of work
      </h2>
      <div className="mt-7">
        {error ? (
          <ProblemNote error={error} onRetry={() => refetch()} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {isPending &&
              Array.from({ length: FIRST }, (_, index) => (
                <li key={index}>
                  <Skeleton className="h-18 rounded-2xl" />
                </li>
              ))}
            <AnimatePresence initial={false}>
              {shown?.map(({ id, name }, index) => {
                const Icon = categoryIcon(name);
                return (
                  <motion.li
                    key={id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.max(index - FIRST, 0) * 0.03 }}
                  >
                    <Link
                      href={`/jobs?categoryId=${id}`}
                      className="group flex h-full min-h-18 items-center gap-4 rounded-2xl border bg-card px-4 py-3 leading-tight font-semibold transition-colors hover:border-primary hover:bg-secondary"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="size-6" aria-hidden="true" />
                      </span>
                      {name}
                    </Link>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
      {data && data.length > FIRST && !showAll && (
        <Button variant="outline" className="mt-5 w-full sm:w-auto" onClick={() => setShowAll(true)}>
          Show all {data.length} kinds of work
        </Button>
      )}
    </section>
  );
}
