import type { Metadata } from "next";
import { SentInvitationsPage } from "@/features/talent/sent-invitations-page";

export const metadata: Metadata = { title: "Invitations" };

export default function Page() {
  return <SentInvitationsPage />;
}
