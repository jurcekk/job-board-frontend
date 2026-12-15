import { describe, expect, it } from "vitest";
import { activeFilters, clean, describeSort, readSearch, searchHref } from "@/features/jobs/search-params";

const read = (query: string) => readSearch(new URLSearchParams(query));

describe("readSearch", () => {
  it("reads every filter, counting pages from 1 in the address", () => {
    expect(
      read("q=nurse&country=ES&city=Madrid&workMode=ON_SITE&employmentType=PART_TIME&experienceLevel=MID&categoryId=13&skills=First+Aid&skills=Care&minSalary=2000&salaryPeriod=MONTH&sort=SALARY&page=3"),
    ).toEqual({
      q: "nurse", country: "ES", city: "Madrid", workMode: "ON_SITE", employmentType: "PART_TIME", experienceLevel: "MID",
      categoryId: 13, skills: ["First Aid", "Care"], minSalary: 2000, salaryPeriod: "MONTH", sort: "SALARY", page: 2,
    });
  });

  it("leaves out what's unknown or broken, so a mistyped link still shows jobs", () => {
    expect(read("country=US&workMode=SPACE&categoryId=abc&page=-4&sort=RANDOM&q=%20%20")).toEqual({ page: 0 });
    expect(read("categoryId=1.5")).toEqual({ page: 0 });
  });

  it("drops a minimum pay without its period, which the backend would refuse", () => {
    expect(read("minSalary=3000")).toEqual({ page: 0 });
    expect(read("salaryPeriod=YEAR")).toEqual({ page: 0 });
  });

  it("removes repeated and empty skills, and keeps at most ten", () => {
    const many = Array.from({ length: 14 }, (_, i) => `skills=S${i}`).join("&");
    expect(read(`skills=Java&skills=Java&skills=&${many}`).skills).toHaveLength(10);
    expect(read("skills=Java&skills=Java&skills=").skills).toEqual(["Java"]);
  });
});

describe("searchHref", () => {
  it("writes a short address", () => {
    expect(searchHref({})).toBe("/jobs");
    expect(searchHref({ q: "nurse", sort: "NEWEST", page: 0 })).toBe("/jobs?q=nurse");
    expect(searchHref({ skills: ["A", "B"], sort: "SALARY", page: 1 })).toBe("/jobs?skills=A&skills=B&sort=SALARY&page=2");
    expect(searchHref({ q: "x", size: 20 }, { job: "7" })).toBe("/jobs?q=x&job=7");
  });

  it("round-trips through readSearch", () => {
    const search = { q: "chef", country: "FR", minSalary: 30000, salaryPeriod: "YEAR" as const, page: 4 };
    expect(read(searchHref(search).split("?")[1])).toEqual(search);
  });
});

describe("activeFilters", () => {
  const categories = [{ id: 13, name: "Healthcare" }];

  it("names each filter in words, with the search left when it's removed", () => {
    const search = { q: "nurse", workMode: "REMOTE" as const, categoryId: 13, skills: ["A", "B"], minSalary: 3000, salaryPeriod: "MONTH" as const, page: 2 };
    const chips = activeFilters(search, categories);
    expect(chips.map(({ label }) => label)).toEqual(["“nurse”", "Work from home", "Healthcare", "A", "B", "At least €3,000 per month"]);
    expect(chips.find(({ key }) => key === "skill-A")?.without).toEqual({
      q: "nurse", workMode: "REMOTE", categoryId: 13, skills: ["B"], minSalary: 3000, salaryPeriod: "MONTH",
    });
    expect(chips.find(({ key }) => key === "minSalary")?.without).toEqual({ q: "nurse", workMode: "REMOTE", categoryId: 13, skills: ["A", "B"] });
  });

  it("covers places, hours and experience, and unknown categories", () => {
    const chips = activeFilters({ country: "SI", city: "Maribor", employmentType: "CONTRACT", experienceLevel: "ENTRY", categoryId: 99 });
    expect(chips.map(({ label }) => label)).toEqual(["Slovenia", "Maribor", "Contract", "Entry level", "Kind of work"]);
  });
});

describe("helpers", () => {
  it("cleans out empty values and names the order", () => {
    expect(clean({ a: undefined, b: "", c: [], d: 0, e: "x" })).toEqual({ d: 0, e: "x" });
    expect(describeSort(undefined)).toBe("Newest first");
    expect(describeSort("SALARY")).toBe("Highest pay first");
  });
});
