import type { Metadata } from "next";
import { ApplicationPage } from "@/features/company/application-page";

export const metadata: Metadata = { title: "Application" };

export default async function Page({ params }: PageProps<"/hiring/applications/[id]">) {
  const { id } = await params;
  return <ApplicationPage id={Number(id)} />;
}
