import type { Metadata } from "next";
import { MyJobsPage } from "@/features/company/my-jobs-page";

export const metadata: Metadata = { title: "Our jobs" };

export default function Page() {
  return <MyJobsPage />;
}
