import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/shared/page-loading";
import { VerifyEmail } from "@/features/auth/verify-email";

export const metadata: Metadata = { title: "Confirm your email" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <VerifyEmail />
    </Suspense>
  );
}
