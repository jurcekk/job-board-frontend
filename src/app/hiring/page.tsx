import type { Metadata } from "next";
import { CompanyHome } from "@/features/company-home/company-home";

export const metadata: Metadata = { title: "Home" };

export default function Page() {
  return <CompanyHome />;
}
