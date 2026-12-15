import type { Metadata } from "next";
import { RequireLogin } from "@/components/layout/require-login";
import { SettingsPage } from "@/features/settings/settings-page";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <RequireLogin>
      <SettingsPage />
    </RequireLogin>
  );
}
