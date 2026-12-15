import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/shared/page-loading";
import { TalentSearchPage } from "@/features/talent/talent-search-page";

export const metadata: Metadata = { title: "Find people" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TalentSearchPage />
    </Suspense>
  );
}
