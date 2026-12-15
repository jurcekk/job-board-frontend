import type { Salary, SalaryPeriod } from "@/lib/api/schemas";
import { countryName } from "@/lib/countries";

const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const eurosAndCents = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

const PER: Record<SalaryPeriod, string> = { HOUR: "an hour", MONTH: "a month", YEAR: "a year" };

/** 3500 → "€3,500", 17.5 → "€17.50" */
export function formatMoney(amount: number): string {
  return Number.isInteger(amount) ? euros.format(amount) : eurosAndCents.format(amount);
}

/** "€3,500 – €4,800" */
export function formatSalaryRange({ min, max }: Pick<Salary, "min" | "max">): string {
  return min === max ? formatMoney(min) : `${formatMoney(min)} – ${formatMoney(max)}`;
}

/** "a month" */
export function formatPeriodOfPay(period: SalaryPeriod): string {
  return PER[period];
}

/** "€3,500 – €4,800 a month" */
export function formatSalary(salary: Salary): string {
  return `${formatSalaryRange(salary)} ${PER[salary.period]}`;
}

/** "Berlin, Germany"; remote jobs often have no city: "Germany". */
export function formatPlace(city: string | null, country: string | null): string {
  return [city, country && countryName(country)].filter(Boolean).join(", ");
}

/** 1200000 → "1.2 MB" */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} MB`;
}

/** plural(1, "job") → "1 job", plural(1200, "job") → "1,200 jobs" */
export function plural(count: number, one: string, many: string = `${one}s`): string {
  return `${count.toLocaleString("en-IE")} ${count === 1 ? one : many}`;
}

/** Up to two letters for a company without a logo: "Northwind Software" → "NS". */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join("");
}
