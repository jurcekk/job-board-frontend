import type { Metadata } from "next";
import { SeekerHome } from "@/features/seeker-home/seeker-home";

export const metadata: Metadata = { title: "Home" };

export default function Page() {
  return <SeekerHome />;
}
