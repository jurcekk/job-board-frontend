import type { Metadata } from "next";
import Link from "next/link";
import { Email, Fill, LegalPage, Section } from "@/features/legal/legal-page";
import { OPERATOR } from "@/lib/operator";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Job Board stores about you, why, who sees it, how long it's kept, and your rights.",
  alternates: { canonical: "/privacy" },
};

const link = "font-medium text-primary underline underline-offset-4";

// Written from what the app really stores (see the backend's database migrations). If the app starts storing
// something new, add it here.
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      intro={
        <p>
          This page explains what we store about you, why, who can see it, how long we keep it, and what you can ask of us. We
          keep only what the site needs to work. There is no advertising, no tracking and no analytics.
        </p>
      }
    >
      <Section title="Who is responsible">
        <p>
          <Fill value={OPERATOR.name} />, <Fill value={OPERATOR.address.join(", ")} /> is responsible for your data on this site
          (the “controller” in the words of the EU’s General Data Protection Regulation, the GDPR). Write to{" "}
          <Email value={OPERATOR.privacyEmail} /> with any question about your data.
        </p>
        {OPERATOR.dataProtectionOfficer && (
          <p>
            Data protection officer: <Fill value={OPERATOR.dataProtectionOfficer} />
          </p>
        )}
      </Section>

      <Section title="What we store, and why">
        <p>
          <strong>Everyone with an account.</strong> Your email address, your password (only as a one-way hash, so nobody can read
          it, not even us), whether you confirmed your email, and when the account was made. We need these to give you an account
          and keep it safe (GDPR Art. 6(1)(b): to provide the service you asked for).
        </p>
        <p>
          <strong>Job seekers.</strong> What you put in your profile: your name, phone number, city and country, a headline and a
          few words about you, your skills, work experience and education, and your CV. When you apply, we store the application:
          the CV you sent with it (kept even if you upload a new one later), your cover letter if you wrote one, and the state of
          the application. We also store the jobs you save
          and the invitations companies send you (Art. 6(1)(b)).
        </p>
        <p>
          <strong>Companies.</strong> The company profile: name, description, website, industry, size, city, country and logo, and
          the jobs you post (Art. 6(1)(b)).
        </p>
        <p>
          <strong>Logins.</strong> For each device you log in on, when the login started, when it was last used and when it ends,
          so we can end it when you log out, change your password or something looks wrong (Art. 6(1)(f): our legitimate interest
          in keeping accounts safe). We don’t store your IP address with it. To slow down people who guess passwords, the server
          remembers wrong passwords for an email address and IP address for 15 minutes, in memory only.
        </p>
        <p>
          <strong>The web server.</strong> Like every web server, ours notes each request with the IP address, the time and the
          page, to keep the site running and to find attacks (Art. 6(1)(f)).
        </p>
      </Section>

      <Section title="Who sees your data">
        <ul>
          <li>
            <strong>Your profile</strong> is private. If you switch on “Companies can find my profile”, logged-in companies can see
            your headline, skills, city and country, experience and education, but not your name, email, phone number or CV. You
            can switch it off at any time.
          </li>
          <li>
            <strong>When you apply</strong> to a job, the company that posted it sees your application: your name, email, phone
            number, profile, CV and cover letter. From then on, that company is responsible for what it does with your application
            under the GDPR, too.
          </li>
          <li>
            <strong>Company profiles and open jobs</strong> are public. Anyone can see them, and search engines may list them.
          </li>
          <li>
            <strong>Service providers</strong> who run parts of the site for us, under a contract that lets them use your data only
            for that (GDPR Art. 28): hosting, <Fill value={OPERATOR.hostingProvider} />; email delivery,{" "}
            <Fill value={OPERATOR.emailProvider} />.
          </li>
        </ul>
        <p>
          We don’t sell your data or give it to anyone else, unless the law makes us. We don’t send it outside the European Economic
          Area{OPERATOR.transfersOutsideEea ? ", except: " : "."} {OPERATOR.transfersOutsideEea && <Fill value={OPERATOR.transfersOutsideEea} />}
        </p>
      </Section>

      <Section title="Emails we send">
        <p>
          Only emails about your account: the link to confirm your email address, the link to set a new password when you ask for
          one, and, for job seekers, a note when a company invites you to apply. No newsletters, no advertising.
        </p>
      </Section>

      <Section title="Cookies and storage in your browser">
        <p>We use only what the site needs to work, so we don’t ask for consent and there is no cookie banner:</p>
        <ul>
          <li>
            <strong>jb_access</strong> and <strong>jb_refresh</strong>: keep you logged in. Scripts on the page can’t read them.
            The first lasts 15 minutes and is renewed while you use the site; the second lasts 30 days from your last visit. Both
            are deleted when you log out.
          </li>
          <li>
            <strong>XSRF-TOKEN</strong>: a random value that proves a request comes from this site and not from another one
            (protection against “cross-site request forgery”).
          </li>
          <li>
            In your browser’s local storage: whether you’re logged in and as whom, your choice of light or dark look, your recent
            searches, and job drafts you haven’t saved yet. A cover letter you’re writing stays in the tab until you send it. None
            of this leaves your browser.
          </li>
        </ul>
      </Section>

      <Section title="How long we keep it">
        <ul>
          <li>Your account and everything in it: until you delete it.</li>
          <li>A login: 30 days after you last used it, or until you log out. We delete the record a week after it ends.</li>
          <li>The link to confirm your email works for 24 hours, the one to set a new password for one hour.</li>
          <li>
            Web server logs: <Fill value={OPERATOR.logRetention} />.
          </li>
          <li>
            Backups of the database, kept in case something breaks: <Fill value={OPERATOR.backupRetention} />. What you delete is
            gone from them after that time too.
          </li>
        </ul>
        <p>
          <strong>When a job seeker deletes their account</strong>, we delete it right away with the profile, CV, applications,
          saved jobs and invitations. Companies can then no longer see those applications.
        </p>
        <p>
          <strong>When a company closes its account</strong>, its jobs disappear and nobody can log in to it any more. We keep the
          company’s name with the applications people sent it, so applicants still see where they applied.
        </p>
      </Section>

      <Section title="Your rights">
        <p>Under the GDPR you can ask us at any time:</p>
        <ul>
          <li>what we store about you, and for a copy of it (Art. 15 and 20),</li>
          <li>to correct it (Art. 16); most of it you can change yourself in your profile,</li>
          <li>
            to delete it (Art. 17); you can do that yourself in{" "}
            <Link href="/settings" className={link}>
              Settings
            </Link>
            ,
          </li>
          <li>to use it only in a limited way (Art. 18), or to stop using it where we rely on our legitimate interest (Art. 21).</li>
        </ul>
        <p>
          Write to <Email value={OPERATOR.privacyEmail} />. We answer within a month. You can also complain to a data protection
          authority, such as ours: <Fill value={OPERATOR.supervisoryAuthority} />.
        </p>
      </Section>

      <Section title="How we protect it">
        <p>
          The site only works over an encrypted connection (HTTPS). Passwords are stored as hashes. Login cookies can’t be read by
          scripts and logins end on their own. If a copied login cookie is ever used next to yours, the login ends at once. Only you and, for
          applications, the company you applied to can see your private data.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          If we change what we store or why, we update this page and the date at the top. For important changes, we tell people
          with an account by email first.
        </p>
      </Section>
    </LegalPage>
  );
}
