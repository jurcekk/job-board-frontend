import { z } from "zod";
import {
  COMPANY_SIZES,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  SALARY_PERIODS,
  WORK_MODES,
} from "@/lib/api/schemas";
import { isCountryCode } from "@/lib/countries";
import { addDays, formatDay, today } from "@/lib/dates";

/**
 * What we send, with the backend's rules in plain words. The forms check against these before sending, and
 * the demo API checks against them again, as the real backend does with its own.
 */

const PASSWORD_MIN = 8;
/** BCrypt reads at most 72 bytes; letters like č count as 2. */
const PASSWORD_MAX_BYTES = 72;
const MAX_MONEY = 99_999_999.99;
export const MAX_DAYS_OPEN = 60;

const tooLong = (max: number) => `Please keep this under ${max.toLocaleString("en-IE")} characters.`;

const requiredText = (max: number, message: string) => z.string().trim().min(1, message).max(max, tooLong(max));

/** An optional text field: empty becomes null, because the backend refuses "" where it expects a pattern. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, tooLong(max))
    .nullish()
    .transform((value) => value || null);

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(254, tooLong(254))
  .pipe(z.email("This doesn't look like an email address. It should look like name@example.com."));

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .refine((value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES, "This password is too long.");

const currentPassword = z.string().min(1, "Enter your password.").max(200, tooLong(200));

const requiredCountry = z.string().refine(isCountryCode, "Choose a country.");
const optionalCountry = z
  .string()
  .nullish()
  .transform((value) => value || null)
  .refine((value) => value === null || isCountryCode(value), "Choose a country from the list.");

const skill = z.string().trim().min(1, "Enter a skill.").max(50, tooLong(50));

// ---- Accounts -----------------------------------------------------------------------------------------

export const loginRequest = z.object({
  email: z.string().trim().min(1, "Enter your email address.").max(254, tooLong(254)),
  password: currentPassword,
});
export type LoginRequest = z.output<typeof loginRequest>;

export const registerUserRequest = z.object({
  firstName: requiredText(100, "Enter your first name."),
  lastName: requiredText(100, "Enter your last name."),
  email,
  password: newPassword,
});
export type RegisterUserRequest = z.output<typeof registerUserRequest>;

export const registerCompanyRequest = z.object({
  name: requiredText(200, "Enter your company's name."),
  email,
  password: newPassword,
});
export type RegisterCompanyRequest = z.output<typeof registerCompanyRequest>;

export const emailRequest = z.object({ email });
export type EmailRequest = z.output<typeof emailRequest>;

export const tokenRequest = z.object({ token: z.string().min(1).max(100) });

export const resetPasswordRequest = z.object({ token: z.string().min(1).max(100), newPassword });
export type ResetPasswordRequest = z.output<typeof resetPasswordRequest>;

export const changePasswordRequest = z.object({ currentPassword, newPassword });
export type ChangePasswordRequest = z.output<typeof changePasswordRequest>;

export const deleteAccountRequest = z.object({ password: currentPassword });

// ---- Job seekers --------------------------------------------------------------------------------------

export const userProfileRequest = z.object({
  firstName: requiredText(100, "Enter your first name."),
  lastName: requiredText(100, "Enter your last name."),
  headline: optionalText(150),
  bio: optionalText(5000),
  phone: optionalText(30).refine(
    (value) => value === null || /^\+?[0-9 ()/-]{6,30}$/.test(value),
    "Enter a phone number with digits only, for example +386 1 234 5678.",
  ),
  city: optionalText(100),
  country: optionalCountry,
  profilePublic: z.boolean(),
});
export type UserProfileRequest = z.output<typeof userProfileRequest>;

export const skillsRequest = z.object({ skills: z.array(skill).max(30, "You can add up to 30 skills.") });

const startDate = z.iso
  .date("Choose a start date.")
  .refine((value) => value <= today(), "The start date can't be in the future.");
const endDate = z.iso
  .date("Choose a valid date.")
  .or(z.literal(""))
  .nullish()
  .transform((value) => value || null);

function endsAfterStart(range: { startDate: string; endDate: string | null }) {
  return range.endDate === null || range.endDate >= range.startDate;
}
const endsTooEarly = { path: ["endDate"], message: "The end date must be after the start date." };

export const experienceRequest = z
  .object({
    jobTitle: requiredText(150, "Enter your job title."),
    companyName: requiredText(150, "Enter the company's name."),
    startDate,
    endDate,
    description: optionalText(2000),
  })
  .refine(endsAfterStart, endsTooEarly);
export type ExperienceRequest = z.output<typeof experienceRequest>;

export const educationRequest = z
  .object({
    school: requiredText(150, "Enter the school's name."),
    degree: optionalText(150),
    fieldOfStudy: optionalText(150),
    startDate,
    endDate,
  })
  .refine(endsAfterStart, endsTooEarly);
export type EducationRequest = z.output<typeof educationRequest>;

export const applyRequest = z.object({ coverLetter: optionalText(5000) });
export type ApplyRequest = z.output<typeof applyRequest>;

// ---- Companies ----------------------------------------------------------------------------------------

export const companyProfileRequest = z.object({
  name: requiredText(200, "Enter your company's name."),
  description: optionalText(5000),
  websiteUrl: optionalText(255).refine(
    (value) => value === null || /^https?:\/\/\S+$/.test(value),
    "A web address starts with https://, for example https://example.com.",
  ),
  industryId: z.number().int().nullable(),
  companySize: z.enum(COMPANY_SIZES).nullable(),
  city: optionalText(100),
  country: optionalCountry,
});
export type CompanyProfileRequest = z.output<typeof companyProfileRequest>;

const money = z
  .number("Enter an amount in euros.")
  .positive("Enter an amount above 0.")
  .max(MAX_MONEY, "This amount is too high.")
  .refine((value) => Number.isInteger(Math.round(value * 1e6) / 1e4), "Use at most 2 decimals.");

/**
 * The expiration date isn't checked here but with `expirationDateProblem`: the backend allows an old date
 * when editing a job without changing it.
 */
export const jobRequest = z
  .object({
    title: requiredText(150, "Give the job a title."),
    description: z
      .string()
      .refine((value) => value.trim().length > 0, "Describe the job.")
      .max(20_000, tooLong(20_000)),
    workMode: z.enum(WORK_MODES, "Choose where the work happens."),
    employmentType: z.enum(EMPLOYMENT_TYPES, "Choose a type of contract."),
    experienceLevel: z.enum(EXPERIENCE_LEVELS, "Choose how much experience is needed."),
    categoryId: z.number("Choose a category.").int(),
    skills: z.array(skill).max(20, "You can add up to 20 skills."),
    salary: z.object({
      min: money,
      max: money,
      currency: z.literal("EUR"),
      period: z.enum(SALARY_PERIODS, "Choose a period."),
    }),
    city: optionalText(100),
    country: requiredCountry,
    expirationDate: z.iso.date("Choose the last day to apply."),
  })
  .refine((job) => job.workMode === "REMOTE" || job.city !== null, {
    path: ["city"],
    message: "Enter the city where the work happens.",
  })
  .refine((job) => job.salary.max >= job.salary.min, {
    path: ["salary", "max"],
    message: "The highest pay can't be lower than the lowest pay.",
  });
export type JobRequest = z.output<typeof jobRequest>;

/** Tomorrow at the earliest, 60 days ahead at the latest. Returns what's wrong, or null. */
export function expirationDateProblem(date: string, now: string = today()): string | null {
  const first = addDays(now, 1);
  const last = addDays(now, MAX_DAYS_OPEN);
  return date >= first && date <= last
    ? null
    : `Choose a date between tomorrow and ${formatDay(last)} (${MAX_DAYS_OPEN} days from today).`;
}

export const decisionRequest = z.object({ status: z.enum(["ACCEPTED", "REJECTED"]) });
export type Decision = z.output<typeof decisionRequest>["status"];

export const inviteRequest = z.object({ jobId: z.number("Choose a job.").int(), message: optionalText(1000) });
export type InviteRequest = z.output<typeof inviteRequest>;
