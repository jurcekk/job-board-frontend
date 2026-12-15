import type { Metadata } from "next";
import { ApplicantsPage } from "@/features/company/applicants-page";

export const metadata: Metadata = { title: "Applicants" };

export default async function Page({ params }: PageProps<"/hiring/jobs/[id]/applicants">) {
  const { id } = await params;
  return <ApplicantsPage jobId={Number(id)} />;
}
