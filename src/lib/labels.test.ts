import { describe, expect, it } from "vitest";
import {
  APPLICATION_STATUSES,
  COMPANY_SIZES,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  INVITATION_STATUSES,
  JOB_SORTS,
  JOB_STATUSES,
  SALARY_PERIODS,
  WORK_MODES,
} from "@/lib/api/schemas";
import { COUNTRIES, countryName, EU_COUNTRY_CODES, isCountryCode } from "@/lib/countries";
import * as labels from "@/lib/labels";

describe("labels", () => {
  it.each([
    [WORK_MODES, labels.WORK_MODE_LABELS],
    [EMPLOYMENT_TYPES, labels.EMPLOYMENT_TYPE_LABELS],
    [EXPERIENCE_LEVELS, labels.EXPERIENCE_LEVEL_LABELS],
    [SALARY_PERIODS, labels.SALARY_PERIOD_LABELS],
    [JOB_SORTS, labels.JOB_SORT_LABELS],
    [JOB_STATUSES, labels.JOB_STATUS_LABELS],
    [APPLICATION_STATUSES, labels.APPLICATION_STATUS_LABELS],
    [APPLICATION_STATUSES, labels.APPLICANT_STATUS_LABELS],
    [INVITATION_STATUSES, labels.INVITATION_STATUS_LABELS],
    [COMPANY_SIZES, labels.COMPANY_SIZE_LABELS],
  ] as const)("has words for every value: %j", (values, words) => {
    for (const value of values) {
      const word = (words as Record<string, string>)[value];
      expect(word).toBeTruthy();
      expect(word).not.toMatch(/_/); // never a raw enum name
    }
  });
});

describe("countries", () => {
  it("knows the 27 EU members, sorted by name", () => {
    expect(EU_COUNTRY_CODES).toHaveLength(27);
    expect(COUNTRIES[0]).toEqual({ code: "AT", name: "Austria" });
    expect(COUNTRIES.map(({ name }) => name)).toEqual([...COUNTRIES.map(({ name }) => name)].sort());
  });

  it("names a code and leaves unknown ones alone", () => {
    expect(countryName("SI")).toBe("Slovenia");
    expect(countryName("GR")).toBe("Greece");
    expect(countryName("US")).toBe("US");
    expect(isCountryCode("DE")).toBe(true);
    expect(isCountryCode("de")).toBe(false);
    expect(isCountryCode(null)).toBe(false);
  });
});
