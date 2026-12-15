import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/shared/page-loading";
import { AuthCard } from "@/features/auth/auth-card";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";

export const metadata: Metadata = { title: "Forgot your password?" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AuthCard title="Forgot your password?" intro="Tell us your email and we'll send you a link to choose a new one."><ForgotPasswordForm /></AuthCard>
    </Suspense>
  );
}
