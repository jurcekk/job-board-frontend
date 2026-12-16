/**
 * Who runs this site, for the privacy policy, the terms and the imprint. Replace every value that starts
 * with "[fill in" before the site goes live (docs/deploy.md has the checklist), and have a lawyer read the
 * three pages: they describe what the app does, but only a lawyer can say what your country requires.
 *
 * Until then the pages say plainly that they aren't finished, and each gap is marked. A value set to "" is left out.
 */
export const OPERATOR = {
  /** The legal name of the company or person running the site. */
  name: "[fill in: legal name of the operator]",
  /** The postal address, one line per item. */
  address: ["[fill in: street and number]", "[fill in: postcode and city]", "[fill in: country]"],
  email: "[fill in: contact email]",
  /** Where people send privacy requests (may be the same as email). */
  privacyEmail: "[fill in: email for privacy requests]",
  /** Where people report illegal content, such as a fake or discriminatory job (EU Digital Services Act). */
  reportEmail: "[fill in: email for reports of illegal content]",
  phone: "[fill in: phone number]",
  /** Who legally represents the operator, e.g. the managing director. */
  representative: "[fill in: name of the managing director or owner]",
  /** The commercial register and number, if the operator is registered. */
  register: "[fill in: commercial register and number, or an empty string to leave it out]",
  vatId: "[fill in: VAT identification number, or an empty string to leave it out]",
  /** Only if the operator must have one (GDPR Art. 37). */
  dataProtectionOfficer: "[fill in: data protection officer's contact, or an empty string to leave it out]",
  /** The data protection authority people can complain to: the one where the operator is established. */
  supervisoryAuthority: "[fill in: name and website of your data protection authority]",
  /** Who stores the site and its data. Name them and where their servers are. */
  hostingProvider: "[fill in: hosting provider, and the country of its servers]",
  /** Who delivers the site's emails. */
  emailProvider: "[fill in: email delivery provider, and the country of its servers]",
  /** Data sent outside the European Economic Area: which provider, and on what basis. "" if there is none. */
  transfersOutsideEea:
    "[fill in: if a service provider is outside the EEA, name it and the safeguard, such as the EU’s standard contractual clauses, or an empty string if there is none]",
  /** How long the web server keeps its access logs (IP addresses). deploy/Caddyfile keeps them 14 days. */
  logRetention: "[fill in: e.g. 14 days]",
  /** How long backups of the database are kept (docs/deploy.md). */
  backupRetention: "[fill in: e.g. 30 days]",
  /** The youngest age at which people may make an account. */
  minimumAge: "[fill in: e.g. 16]",
  /** The limitation of liability in the terms, as your country's law allows it. */
  liability: "[fill in: your limitation of liability, as the law of your country allows]",
  /** Languages besides English in which reports of illegal content are answered. */
  reportLanguages: "[fill in: other languages, or an empty string to leave it out]",
  /** Whether you take part in consumer dispute resolution, as some countries require you to say. */
  disputeResolution: "[fill in: whether you take part in dispute resolution before a consumer arbitration board]",
  /** Whose law applies to the terms. */
  governingLaw: "[fill in: country whose law applies]",
  /** When the three pages were last changed, e.g. "1 March 2027". */
  lastUpdated: "[fill in: date]",
};

/** Whether a value still waits for the operator's details. */
export function isPlaceholder(value: string): boolean {
  return value.startsWith("[fill in");
}

/** Whether anything at all still waits, so the pages can say they aren't finished. */
export const OPERATOR_INCOMPLETE = Object.values(OPERATOR).some((value) =>
  typeof value === "string" ? isPlaceholder(value) : value.some(isPlaceholder),
);
