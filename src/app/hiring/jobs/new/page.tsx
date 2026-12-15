import type { Metadata } from "next";
import { NewJobPage } from "@/features/company/job-pages";

export const metadata: Metadata = { title: "Post a job" };

export default function Page() {
  return <NewJobPage />;
}
