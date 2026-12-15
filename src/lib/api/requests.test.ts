import { describe, expect, it } from "vitest";
import {
  companyProfileRequest,
  educationRequest,
  experienceRequest,
  expirationDateProblem,
  jobRequest,
  registerUserRequest,
  userProfileRequest,
} from "@/lib/api/requests";
import { addDays, today } from "@/lib/dates";

const messages = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((result.error?.issues ?? []).map(({ path, message }) => [path.join("."), message]));

describe("sign-up", () => {
  it("explains each problem in plain words", () => {
    const result = registerUserRequest.safeParse({ firstName: " ", lastName: "Novak", email: "anna", password: "short" });
    expect(messages(result)).toEqual({
      firstName: "Enter your first name.",
      email: "This doesn't look like an email address. It should look like name@example.com.",
      password: "Use at least 8 characters.",
    });
  });

  it("trims names and email, and refuses passwords over 72 bytes", () => {
    const ok = registerUserRequest.parse({ firstName: " Anna ", lastName: "Novak", email: " anna@example.com ", password: "12345678" });
    expect(ok).toMatchObject({ firstName: "Anna", email: "anna@example.com" });
    const long = registerUserRequest.safeParse({ firstName: "A", lastName: "N", email: "a@b.si", password: "č".repeat(37) });
    expect(messages(long)).toEqual({ password: "This password is too long." });
  });
});

describe("profiles", () => {
  const base = { firstName: "Anna", lastName: "Novak", profilePublic: true };

  it("turns empty optional fields into null, which the backend accepts", () => {
    expect(userProfileRequest.parse({ ...base, headline: "", phone: "  ", country: "", city: "" })).toMatchObject({
      headline: null, phone: null, country: null, city: null,
    });
  });

  it("checks phone numbers, countries and web addresses", () => {
    expect(messages(userProfileRequest.safeParse({ ...base, phone: "call me", country: "US" }))).toEqual({
      phone: "Enter a phone number with digits only, for example +386 1 234 5678.",
      country: "Choose a country from the list.",
    });
    expect(userProfileRequest.parse({ ...base, phone: "+386 1 234 5678" }).phone).toBe("+386 1 234 5678");
    const company = { name: "Northwind", industryId: null, companySize: null };
    expect(messages(companyProfileRequest.safeParse({ ...company, websiteUrl: "northwind.example" }))).toEqual({
      websiteUrl: "A web address starts with https://, for example https://example.com.",
    });
  });

  it("wants the end of a job or school after its start, and no start in the future", () => {
    const job = { jobTitle: "Nurse", companyName: "Clinic", startDate: "2020-05-01" };
    expect(messages(experienceRequest.safeParse({ ...job, endDate: "2019-01-01" }))).toEqual({
      endDate: "The end date must be after the start date.",
    });
    expect(experienceRequest.parse({ ...job, endDate: "" }).endDate).toBeNull();
    expect(messages(educationRequest.safeParse({ school: "Uni", startDate: addDays(today(), 3) }))).toEqual({
      startDate: "The start date can't be in the future.",
    });
  });
});

describe("job postings", () => {
  const job = {
    title: "Nurse", description: "Care for patients.", workMode: "ON_SITE", employmentType: "FULL_TIME",
    experienceLevel: "MID", categoryId: 13, skills: ["First Aid"],
    salary: { min: 3000, max: 4000, currency: "EUR", period: "MONTH" }, city: "Madrid", country: "ES",
    expirationDate: addDays(today(), 30),
  };

  it("accepts a complete job", () => {
    expect(jobRequest.safeParse(job).success).toBe(true);
  });

  it("needs a city unless the work is from home", () => {
    expect(messages(jobRequest.safeParse({ ...job, city: "" }))).toEqual({ city: "Enter the city where the work happens." });
    expect(jobRequest.safeParse({ ...job, city: "", workMode: "REMOTE" }).success).toBe(true);
  });

  it("only takes EU countries and euros, like the backend (400 otherwise)", () => {
    expect(messages(jobRequest.safeParse({ ...job, country: "CH" }))).toHaveProperty("country");
    expect(messages(jobRequest.safeParse({ ...job, salary: { ...job.salary, currency: "USD" } }))).toHaveProperty("salary.currency");
  });

  it("checks the pay", () => {
    expect(messages(jobRequest.safeParse({ ...job, salary: { ...job.salary, min: 5000 } }))).toEqual({
      "salary.max": "The highest pay can't be lower than the lowest pay.",
    });
    expect(messages(jobRequest.safeParse({ ...job, salary: { ...job.salary, min: 10.005 } }))).toEqual({
      "salary.min": "Use at most 2 decimals.",
    });
    expect(messages(jobRequest.safeParse({ ...job, salary: { ...job.salary, min: -1 } }))["salary.min"]).toBe(
      "Enter an amount above 0.",
    );
  });

  it("allows an expiration date from tomorrow to 60 days ahead", () => {
    const now = "2026-12-14";
    expect(expirationDateProblem("2026-12-15", now)).toBeNull();
    expect(expirationDateProblem("2027-02-12", now)).toBeNull();
    expect(expirationDateProblem("2026-12-14", now)).toMatch(/between tomorrow and 12 February 2027/);
    expect(expirationDateProblem("2027-02-13", now)).not.toBeNull();
  });
});
