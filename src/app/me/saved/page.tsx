import type { Metadata } from "next";
import { SavedJobsPage } from "@/features/saved/saved-jobs-page";

export const metadata: Metadata = { title: "Saved jobs" };

export default function Page() {
  return <SavedJobsPage />;
}
