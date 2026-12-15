import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/shared/page-loading";
import { CheckEmail } from "@/features/auth/check-email";

export const metadata: Metadata = { title: "Check your email" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CheckEmail />
    </Suspense>
  );
}
