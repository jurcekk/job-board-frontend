import { describe, expect, it } from "vitest";
import { addDays, closesIn, daysBetween, formatDay, formatMonth, formatPeriod, marketDay, timeAgo, today } from "@/lib/dates";

describe("dates", () => {
  it("counts days in Brussels time, not the visitor's", () => {
    // 23:30 UTC on 14 December is already 15 December in Brussels.
    expect(marketDay("2026-12-14T23:30:00Z")).toBe("2026-12-15");
    expect(marketDay(new Date("2026-07-01T21:59:00Z"))).toBe("2026-07-01");
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("adds and counts days across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysBetween("2026-12-14", "2027-02-12")).toBe(60);
    expect(daysBetween("2026-12-14", "2026-12-10")).toBe(-4);
  });

  it("writes dates in words", () => {
    expect(formatDay("2027-02-02")).toBe("2 February 2027");
    expect(formatMonth("2024-03-01")).toBe("March 2024");
    expect(formatPeriod("2019-09-01", "2022-06-30")).toBe("September 2019 – June 2022");
    expect(formatPeriod("2022-03-01", null)).toBe("March 2022 – now");
  });

  it("says how long ago something happened", () => {
    const now = "2026-12-14";
    expect(timeAgo("2026-12-14T08:00:00Z", now)).toBe("today");
    expect(timeAgo("2026-12-13T08:00:00Z", now)).toBe("yesterday");
    expect(timeAgo("2026-12-09T08:00:00Z", now)).toBe("5 days ago");
    expect(timeAgo("2026-10-01T08:00:00Z", now)).toBe("on 1 October 2026");
  });

  it("says when a job closes", () => {
    const now = "2026-12-14";
    expect(closesIn("2026-12-14", now)).toBe("Closes today");
    expect(closesIn("2026-12-15", now)).toBe("Closes tomorrow");
    expect(closesIn("2026-12-19", now)).toBe("Closes in 5 days");
    expect(closesIn("2026-12-10", now)).toBe("Closed on 10 December 2026");
  });
});
