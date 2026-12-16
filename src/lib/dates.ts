/**
 * Dates come in two kinds: an instant ("2026-12-14T16:19:31Z", when something happened) and a plain date
 * ("2027-02-02", an expiration date). "Today" always means today in Brussels, like on the backend.
 */
export const MARKET_TIME_ZONE = "Europe/Brussels";
const DAY_MS = 24 * 60 * 60 * 1000;

const isoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: MARKET_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const longDay = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const monthAndYear = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });

/** The plain date of an instant in Brussels, e.g. "2026-12-14". */
export function marketDay(at: Date | string): string {
  return isoDay.format(typeof at === "string" ? new Date(at) : at);
}

export function today(): string {
  return marketDay(new Date());
}

function utc(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

export function addDays(day: string, days: number): string {
  return new Date(utc(day) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from one plain date to another; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY_MS);
}

/** "2027-02-02" → "2 February 2027" */
export function formatDay(day: string): string {
  return longDay.format(utc(day));
}

/** "2024-03-01" → "March 2024" */
export function formatMonth(day: string): string {
  return monthAndYear.format(utc(day));
}

/** "March 2024 – now", "September 2019 – June 2022" */
export function formatPeriod(start: string, end: string | null): string {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "now"}`;
}

/** An instant in words: "today", "yesterday", "5 days ago", and after a month the date itself. */
export function timeAgo(instant: string, now: string = today()): string {
  const day = marketDay(instant);
  const days = daysBetween(day, now);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return `on ${formatDay(day)}`;
}

/** How long a job can still be applied to: "Closes today", "Closes in 5 days", "Closed on 1 March 2027". */
export function closesIn(expirationDate: string, now: string = today()): string {
  const days = daysBetween(now, expirationDate);
  if (days < 0) return `Closed on ${formatDay(expirationDate)}`;
  if (days === 0) return "Closes today";
  if (days === 1) return "Closes tomorrow";
  return `Closes in ${days} days`;
}

const marketOffset = new Intl.DateTimeFormat("en", { timeZone: MARKET_TIME_ZONE, timeZoneName: "longOffset" });

/** The last second of a day in Brussels, with its offset: "2027-02-02T23:59:59+01:00" (+02:00 in summer). */
export function endOfMarketDay(day: string): string {
  const name = marketOffset.formatToParts(new Date(`${day}T12:00:00Z`)).find((part) => part.type === "timeZoneName");
  const offset = name?.value.replace("GMT", "") || "+00:00";
  return `${day}T23:59:59${offset}`;
}
