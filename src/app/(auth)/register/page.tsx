import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/shared/page-loading";
import { AuthCard } from "@/features/auth/auth-card";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AuthCard title="Create your account" intro="Free, and it takes a minute."><RegisterForm /></AuthCard>
    </Suspense>
  );
}
