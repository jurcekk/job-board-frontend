import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/shared/page-loading";
import { AuthCard } from "@/features/auth/auth-card";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AuthCard title="Log in" intro="Welcome back."><LoginForm /></AuthCard>
    </Suspense>
  );
}
