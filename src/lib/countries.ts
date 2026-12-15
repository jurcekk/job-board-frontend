/** The 27 EU member states (ISO 3166 alpha-2), the only countries the backend accepts. */
export const EU_COUNTRY_CODES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
] as const;

export type CountryCode = (typeof EU_COUNTRY_CODES)[number];

// Written out rather than Intl.DisplayNames, whose names differ between Node and browsers ("Czechia" /
// "Czech Republic") and would cause hydration mismatches.
const NAMES: Record<CountryCode, string> = {
  AT: "Austria", BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia", DK: "Denmark",
  EE: "Estonia", FI: "Finland", FR: "France", DE: "Germany", GR: "Greece", HU: "Hungary", IE: "Ireland",
  IT: "Italy", LV: "Latvia", LT: "Lithuania", LU: "Luxembourg", MT: "Malta", NL: "Netherlands", PL: "Poland",
  PT: "Portugal", RO: "Romania", SK: "Slovakia", SI: "Slovenia", ES: "Spain", SE: "Sweden",
};

/** For select boxes, in the order people look for them: by name. */
export const COUNTRIES = EU_COUNTRY_CODES.map((code) => ({ code, name: NAMES[code] })).sort((a, b) =>
  a.name.localeCompare(b.name, "en"),
);

export function isCountryCode(value: string | null | undefined): value is CountryCode {
  return EU_COUNTRY_CODES.includes(value as CountryCode);
}

/** "SI" → "Slovenia"; an unknown code stays as it is. */
export function countryName(code: string): string {
  return isCountryCode(code) ? NAMES[code] : code;
}
