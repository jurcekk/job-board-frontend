import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireLogin } from "@/components/layout/require-login";
import { PageLoading } from "@/components/shared/page-loading";
import { ApplyFlow } from "@/features/apply/apply-flow";

export const metadata: Metadata = { title: "Apply" };

export default async function Page({ params }: PageProps<"/jobs/[id]/apply">) {
  const { id } = await params;
  return (
    <RequireLogin role="USER">
      <Suspense fallback={<PageLoading />}>
        <ApplyFlow id={Number(id)} />
      </Suspense>
    </RequireLogin>
  );
}
