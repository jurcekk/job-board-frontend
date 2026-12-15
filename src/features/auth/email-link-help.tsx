"use client";

import { MailOpen } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";
import { IS_DEMO } from "@/lib/config";

type Kind = "EMAIL_VERIFICATION" | "PASSWORD_RESET";

const PAGE: Record<Kind, string> = { EMAIL_VERIFICATION: "/verify-email", PASSWORD_RESET: "/reset-password" };

/**
 * The demo sends no real email, so it shows the link the email would contain. When the site runs on the
 * developer's own computer, the backend's emails land in Mailpit instead of a real inbox.
 */
export function EmailLinkHelp({ email, kind, version = 0 }: { email: string; kind: Kind; version?: number }) {
  const [link, setLink] = useState<string | null>(null);
  const hydrated = useHydrated();
  const local = hydrated && !IS_DEMO && ["localhost", "127.0.0.1"].includes(window.location.hostname);

  useEffect(() => {
    let current = true;
    if (IS_DEMO) {
      void import("@/lib/demo/server").then(({ demoInbox }) => {
        const message = demoInbox(email, kind);
        if (current) setLink(message ? `${PAGE[kind]}?token=${message.token}` : null);
      });
    }
    return () => {
      current = false;
    };
  }, [email, kind, version]);

  if (IS_DEMO && link) {
    return (
      <Notice tone="warning" title="Demo: no real email is sent">
        <p>This is the link the email would contain.</p>
        <Button variant="marigold" asChild className="justify-self-start">
          <Link href={link}>
            <MailOpen aria-hidden="true" />
            Open the email&apos;s link
          </Link>
        </Button>
      </Notice>
    );
  }
  if (local) {
    return (
      <Notice title="Running on your own computer?">
        <p>
          The backend&apos;s emails go to Mailpit:{" "}
          <a href="http://localhost:8025" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
            open Mailpit
          </a>
          .
        </p>
      </Notice>
    );
  }
  return null;
}
