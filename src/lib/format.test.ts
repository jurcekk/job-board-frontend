import { describe, expect, it } from "vitest";
import {
  formatFileSize,
  formatMoney,
  formatPlace,
  formatSalary,
  formatSalaryRange,
  initials,
  plural,
} from "@/lib/format";

describe("money", () => {
  it("shows whole euros without cents and other amounts with them", () => {
    expect(formatMoney(3500)).toBe("€3,500");
    expect(formatMoney(17.5)).toBe("€17.50");
  });

  it("writes a range, or one amount when both ends are equal", () => {
    expect(formatSalaryRange({ min: 3500, max: 4800 })).toBe("€3,500 – €4,800");
    expect(formatSalaryRange({ min: 20, max: 20 })).toBe("€20");
  });

  it("says what the pay is per", () => {
    expect(formatSalary({ min: 20, max: 27, currency: "EUR", period: "HOUR" })).toBe("€20 – €27 an hour");
    expect(formatSalary({ min: 34000, max: 42000, currency: "EUR", period: "YEAR" })).toBe("€34,000 – €42,000 a year");
    expect(formatSalary({ min: 3000, max: 4000, currency: "EUR", period: "MONTH" })).toBe("€3,000 – €4,000 a month");
  });
});

describe("places", () => {
  it("names the country and leaves out a missing city", () => {
    expect(formatPlace("Berlin", "DE")).toBe("Berlin, Germany");
    expect(formatPlace(null, "IE")).toBe("Ireland");
    expect(formatPlace(null, null)).toBe("");
  });
});

describe("small helpers", () => {
  it("writes file sizes people understand", () => {
    expect(formatFileSize(900)).toBe("900 bytes");
    expect(formatFileSize(250 * 1024)).toBe("250 KB");
    expect(formatFileSize(2 * 1024 * 1024)).toBe("2 MB");
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe("1.5 MB");
  });

  it("counts in words", () => {
    expect(plural(1, "job")).toBe("1 job");
    expect(plural(1200, "job")).toBe("1,200 jobs");
    expect(plural(2, "person", "people")).toBe("2 people");
  });

  it("takes up to two initials, also from accented names", () => {
    expect(initials("Northwind Software")).toBe("NS");
    expect(initials("Wisła Games")).toBe("WG");
    expect(initials("Élan")).toBe("É");
    expect(initials("Brera Design Studio")).toBe("BD");
  });
});
