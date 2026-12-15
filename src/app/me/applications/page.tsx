import type { Metadata } from "next";
import { MyApplicationsPage } from "@/features/applications/my-applications-page";

export const metadata: Metadata = { title: "Applications" };

export default function Page() {
  return <MyApplicationsPage />;
}
