import type { Metadata } from "next";
import { EditJobPage } from "@/features/company/job-pages";

export const metadata: Metadata = { title: "Change the job" };

export default async function Page({ params }: PageProps<"/hiring/jobs/[id]/edit">) {
  const { id } = await params;
  return <EditJobPage id={Number(id)} />;
}
