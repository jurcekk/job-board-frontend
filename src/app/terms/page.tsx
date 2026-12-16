import type { Metadata } from "next";
import Link from "next/link";
import { Email, Fill, LegalPage, Section } from "@/features/legal/legal-page";
import { OPERATOR } from "@/lib/operator";

export const metadata: Metadata = {
  title: "Terms",
  description: "The rules for using Job Board, for job seekers and for companies.",
  alternates: { canonical: "/terms" },
};

const link = "font-medium text-primary underline underline-offset-4";

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      intro={
        <p>
          These are the rules for using Job Board. By making an account you agree to them. They are written to be read: if
          something is unclear, write to <Email value={OPERATOR.email} />.
        </p>
      }
    >
      <Section title="What Job Board is">
        <p>
          Job Board brings together companies that are hiring in the European Union and people looking for work. Companies post
          jobs, each with its salary; job seekers find them and apply. Job Board is run by <Fill value={OPERATOR.name} /> (see
          the{" "}
          <Link href="/imprint" className={link}>
            imprint
          </Link>
          ). We are not part of any job contract: that is between you and the company.
        </p>
        <p>Using Job Board is free for job seekers.</p>
      </Section>

      <Section title="Your account">
        <ul>
          <li>
            You must be at least <Fill value={OPERATOR.minimumAge} /> years old to make an account.
          </li>
          <li>
            One account per person or company. What you put in it must be true, and a company account must be made by someone
            allowed to act for that company.
          </li>
          <li>Keep your password to yourself. If you think someone else knows it, change it: that logs out every other device.</li>
          <li>
            You can delete your account at any time in{" "}
            <Link href="/settings" className={link}>
              Settings
            </Link>
            . The{" "}
            <Link href="/privacy" className={link}>
              privacy page
            </Link>{" "}
            says what happens to your data then.
          </li>
        </ul>
      </Section>

      <Section title="For companies">
        <ul>
          <li>Post only real jobs that you mean to fill, with the salary you really mean to pay.</li>
          <li>
            Jobs must be lawful and must not discriminate, for example by gender, age, origin, religion, disability or sexual
            orientation.
          </li>
          <li>
            Use what applicants and the people you find send you only to fill your jobs. You are responsible for it under the GDPR
            from the moment you receive it: keep it safe, and delete it when you no longer need it for the hiring.
          </li>
          <li>Invite people only to jobs that fit them, and don’t send them anything else through Job Board.</li>
        </ul>
      </Section>

      <Section title="For everyone">
        <ul>
          <li>Don’t post anything unlawful, misleading or hurtful, or anything that isn’t yours to post.</li>
          <li>
            Don’t try to get into other people’s accounts, collect data from the site in bulk, or disturb the site in any way.
          </li>
        </ul>
        <p>
          We may remove content or close accounts that break these rules. Unless the law or someone’s safety stands in the way, we
          tell you why and you can answer us.
        </p>
      </Section>

      <Section title="Reporting illegal content">
        <p>
          If you see a job or a company profile that you think is illegal, write to <Email value={OPERATOR.reportEmail} /> with the
          address of the page and why. We look at every report, act quickly, and tell you what we decided.
        </p>
      </Section>

      <Section title="If something goes wrong">
        <p>
          We work to keep Job Board running and your data safe, but we can’t promise the site is always available or free of
          errors, and we don’t check every job. We aren’t responsible for what companies or job seekers say or do, or for what
          happens between them. <Fill value={OPERATOR.liability} />
        </p>
      </Section>

      <Section title="Changes, and which law applies">
        <p>
          If we change these terms, we update this page and the date at the top, and tell people with an account by email before
          important changes take effect. These terms are governed by the law of <Fill value={OPERATOR.governingLaw} />. If you
          live in the EU, you also keep the protection your own country’s consumer law gives you.
        </p>
      </Section>
    </LegalPage>
  );
}
