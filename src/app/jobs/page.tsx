import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/shared/page-loading";
import { JobSearchPage } from "@/features/jobs/job-search-page";

export const metadata: Metadata = { title: "Find jobs" };

export default function JobsPage() {
  // The search lives in the address; reading it needs a Suspense boundary for the static build.
  return (
    <Suspense fallback={<PageLoading label="Loading jobs" />}>
      <JobSearchPage />
    </Suspense>
  );
}
