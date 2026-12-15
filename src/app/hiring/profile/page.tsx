import type { Metadata } from "next";
import { CompanyProfilePage } from "@/features/company/company-profile-page";

export const metadata: Metadata = { title: "Company profile" };

export default function Page() {
  return <CompanyProfilePage />;
}
