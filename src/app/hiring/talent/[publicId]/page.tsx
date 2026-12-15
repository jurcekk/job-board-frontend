import type { Metadata } from "next";
import { TalentPage } from "@/features/talent/talent-page";

export const metadata: Metadata = { title: "Profile" };

export default async function Page({ params }: PageProps<"/hiring/talent/[publicId]">) {
  const { publicId } = await params;
  return <TalentPage publicId={publicId} />;
}
