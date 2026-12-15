"use client";

import { useEffect } from "react";
import { ProblemNote } from "@/components/shared/problem-note";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="page-x py-20">
      <h1 className="mb-7 text-center text-3xl font-bold">That didn&apos;t work</h1>
      <ProblemNote error={error} onRetry={retry} className="mx-auto max-w-xl" />
    </div>
  );
}
