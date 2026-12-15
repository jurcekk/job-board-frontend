import type { Metadata } from "next";
import { MyInvitationsPage } from "@/features/invitations/my-invitations-page";

export const metadata: Metadata = { title: "Invitations" };

export default function Page() {
  return <MyInvitationsPage />;
}
