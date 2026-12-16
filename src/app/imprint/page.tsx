import type { Metadata } from "next";
import { Email, Fill, LegalPage, Section } from "@/features/legal/legal-page";
import { OPERATOR } from "@/lib/operator";

export const metadata: Metadata = {
  title: "Imprint",
  description: "Who runs Job Board, and how to reach them.",
  alternates: { canonical: "/imprint" },
};

// What the EU's e-Commerce Directive (Art. 5) asks a website to say about who runs it. Some countries, such as
// Germany and Austria, ask for more: the lawyer who checks these pages will know.
export default function ImprintPage() {
  return (
    <LegalPage title="Imprint" intro={<p>Who runs Job Board, and how to reach us.</p>}>
      <Section title="Operator">
        <address className="not-italic">
          <Fill value={OPERATOR.name} />
          {OPERATOR.address.map((line) => (
            <span key={line} className="block">
              <Fill value={line} />
            </span>
          ))}
        </address>
        <p>
          Represented by: <Fill value={OPERATOR.representative} />
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Email: <Email value={OPERATOR.email} />
          <br />
          Phone: <Fill value={OPERATOR.phone} />
        </p>
      </Section>

      {(OPERATOR.register || OPERATOR.vatId) && (
        <Section title="Register and tax">
          {OPERATOR.register && (
            <p>
              Register: <Fill value={OPERATOR.register} />
            </p>
          )}
          {OPERATOR.vatId && (
            <p>
              VAT ID: <Fill value={OPERATOR.vatId} />
            </p>
          )}
        </Section>
      )}

      <Section title="Reporting illegal content">
        <p>
          Contact point under the EU Digital Services Act, for authorities and for anyone reporting illegal content:{" "}
          <Email value={OPERATOR.reportEmail} />. We answer in English
          {OPERATOR.reportLanguages && (
            <>
              {" "}and <Fill value={OPERATOR.reportLanguages} />
            </>
          )}
          .
        </p>
      </Section>

      <Section title="Online dispute resolution">
        <p>
          <Fill value={OPERATOR.disputeResolution} />
        </p>
      </Section>
    </LegalPage>
  );
}
