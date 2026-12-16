import { z } from "zod";

/**
 * What the backend sends, written by hand from its Java records (the OpenAPI file doesn't say which fields
 * can be null). `npm run test:contract` checks these schemas against the running backend.
 */

// ---- Enums ------------------------------------------------------------------------------------------

export const ROLES = ["USER", "COMPANY"] as const;
export const WORK_MODES = ["ON_SITE", "HYBRID", "REMOTE"] as const;
export const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "TEMPORARY", "INTERNSHIP"] as const;
export const EXPERIENCE_LEVELS = ["ENTRY", "JUNIOR", "MID", "SENIOR", "LEAD"] as const;
export const SALARY_PERIODS = ["HOUR", "MONTH", "YEAR"] as const;
export const JOB_STATUSES = ["DRAFT", "PUBLISHED", "CLOSED"] as const;
export const JOB_SORTS = ["NEWEST", "SALARY"] as const;
export const APPLICATION_STATUSES = ["APPLIED", "REVIEWED", "ACCEPTED", "REJECTED", "WITHDRAWN"] as const;
export const INVITATION_STATUSES = ["PENDING", "APPLIED", "DECLINED"] as const;
export const COMPANY_SIZES = ["S_1_10", "S_11_50", "S_51_200", "S_201_500", "S_501_1000", "S_1000_PLUS"] as const;

export type Role = (typeof ROLES)[number];
export type WorkMode = (typeof WORK_MODES)[number];
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export type SalaryPeriod = (typeof SALARY_PERIODS)[number];
export type JobStatus = (typeof JOB_STATUSES)[number];
export type JobSort = (typeof JOB_SORTS)[number];
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];
export type CompanySize = (typeof COMPANY_SIZES)[number];

// ---- Shared pieces ----------------------------------------------------------------------------------

const id = z.number().int();
/** "2026-12-14T16:19:31.321291Z" */
const instant = z.iso.datetime();
/** "2027-02-02" */
const localDate = z.iso.date();

export const referenceItemSchema = z.object({ id, name: z.string() });
export type ReferenceItem = z.infer<typeof referenceItemSchema>;

export const fileInfoSchema = z.object({
  filename: z.string(),
  contentType: z.string(),
  sizeBytes: z.number(),
  uploadedAt: instant,
});
export type FileInfo = z.infer<typeof fileInfoSchema>;

/** Pages are numbered from 0. */
export function pageOf<T extends z.ZodType>(item: T) {
  return z.object({
    content: z.array(item),
    page: z.number().int(),
    size: z.number().int(),
    totalElements: z.number().int(),
    totalPages: z.number().int(),
  });
}
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// ---- Accounts ---------------------------------------------------------------------------------------

export const accountSchema = z.object({
  id,
  email: z.string(),
  role: z.enum(ROLES),
  emailVerified: z.boolean(),
});
export type Account = z.infer<typeof accountSchema>;

export const loginResponseSchema = z.object({
  accessToken: z.string(),
  tokenType: z.literal("Bearer"),
  /** Seconds. */
  expiresIn: z.number(),
});
export type LoginResponse = z.infer<typeof loginResponseSchema>;

// ---- Companies --------------------------------------------------------------------------------------

export const companySummarySchema = z.object({ id, name: z.string(), logoUrl: z.string().nullable() });
export type CompanySummary = z.infer<typeof companySummarySchema>;

export const companyPageSchema = z.object({
  id,
  name: z.string(),
  description: z.string().nullable(),
  websiteUrl: z.string().nullable(),
  industry: referenceItemSchema.nullable(),
  companySize: z.enum(COMPANY_SIZES).nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  logoUrl: z.string().nullable(),
});
export type CompanyPage = z.infer<typeof companyPageSchema>;

/** A company in the list of companies that are hiring: those with at least one open job. */
export const hiringCompanySchema = z.object({
  id,
  name: z.string(),
  logoUrl: z.string().nullable(),
  industry: referenceItemSchema.nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  openJobs: z.number().int(),
});
export type HiringCompany = z.infer<typeof hiringCompanySchema>;

/** The company's own profile: its public page plus the login email. */
export const companyProfileSchema = companyPageSchema.extend({ email: z.string() });
export type CompanyProfile = z.infer<typeof companyProfileSchema>;

// ---- Jobs -------------------------------------------------------------------------------------------

export const salarySchema = z.object({
  min: z.number(),
  max: z.number(),
  currency: z.literal("EUR"),
  period: z.enum(SALARY_PERIODS),
});
export type Salary = z.infer<typeof salarySchema>;

export const jobSummarySchema = z.object({
  id,
  company: companySummarySchema,
  title: z.string(),
  workMode: z.enum(WORK_MODES),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  experienceLevel: z.enum(EXPERIENCE_LEVELS),
  category: referenceItemSchema,
  salary: salarySchema,
  city: z.string().nullable(),
  country: z.string(),
  status: z.enum(JOB_STATUSES),
  expirationDate: localDate,
  publishedAt: instant.nullable(),
});
export type JobSummary = z.infer<typeof jobSummarySchema>;

export const jobSchema = jobSummarySchema.extend({
  /** Markdown. */
  description: z.string(),
  skills: z.array(z.string()),
  createdAt: instant,
  updatedAt: instant,
});
export type Job = z.infer<typeof jobSchema>;

/** One of the company's own jobs, with how many people applied (withdrawn ones not counted) and how many are new. */
export const ownJobSchema = jobSummarySchema.extend({
  applicantCount: z.number().int(),
  newApplicantCount: z.number().int(),
});
export type OwnJob = z.infer<typeof ownJobSchema>;

/** A job inside an application or invitation. A deleted job keeps only its company: removed = true. */
export const jobReferenceSchema = z.object({
  id: id.nullable(),
  title: z.string().nullable(),
  company: companySummarySchema,
  removed: z.boolean(),
});
export type JobReference = z.infer<typeof jobReferenceSchema>;

export const savedJobSchema = z.object({ job: jobSummarySchema, savedAt: instant });
export type SavedJob = z.infer<typeof savedJobSchema>;

// ---- Job seekers ------------------------------------------------------------------------------------

export const experienceSchema = z.object({
  id,
  jobTitle: z.string(),
  companyName: z.string(),
  startDate: localDate,
  endDate: localDate.nullable(),
  description: z.string().nullable(),
});
export type Experience = z.infer<typeof experienceSchema>;

export const educationSchema = z.object({
  id,
  school: z.string(),
  degree: z.string().nullable(),
  fieldOfStudy: z.string().nullable(),
  startDate: localDate,
  endDate: localDate.nullable(),
});
export type Education = z.infer<typeof educationSchema>;

export const userProfileSchema = z.object({
  id,
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  headline: z.string().nullable(),
  bio: z.string().nullable(),
  phone: z.string().nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  profilePublic: z.boolean(),
  skills: z.array(z.string()),
  experiences: z.array(experienceSchema),
  educations: z.array(educationSchema),
  cv: fileInfoSchema.nullable(),
});
export type UserProfile = z.infer<typeof userProfileSchema>;

// ---- Applications -----------------------------------------------------------------------------------

export const myApplicationSchema = z.object({
  id,
  job: jobReferenceSchema,
  status: z.enum(APPLICATION_STATUSES),
  coverLetter: z.string().nullable(),
  cv: fileInfoSchema,
  appliedAt: instant,
  updatedAt: instant,
});
export type MyApplication = z.infer<typeof myApplicationSchema>;

export const applicantSummarySchema = z.object({
  id,
  firstName: z.string(),
  lastName: z.string(),
  headline: z.string().nullable(),
  status: z.enum(APPLICATION_STATUSES),
  appliedAt: instant,
});
export type ApplicantSummary = z.infer<typeof applicantSummarySchema>;

export const applicationDetailsSchema = z.object({
  id,
  jobId: id,
  jobTitle: z.string(),
  applicant: z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    phone: z.string().nullable(),
    headline: z.string().nullable(),
    city: z.string().nullable(),
    country: z.string().nullable(),
  }),
  coverLetter: z.string().nullable(),
  cv: fileInfoSchema,
  cvUrl: z.string(),
  status: z.enum(APPLICATION_STATUSES),
  appliedAt: instant,
  reviewedAt: instant.nullable(),
  updatedAt: instant,
});
export type ApplicationDetails = z.infer<typeof applicationDetailsSchema>;

// ---- Talent search and invitations --------------------------------------------------------------------

export const talentSummarySchema = z.object({
  publicId: z.uuid(),
  headline: z.string().nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  skills: z.array(z.string()),
});
export type TalentSummary = z.infer<typeof talentSummarySchema>;

export const talentProfileSchema = talentSummarySchema.extend({
  bio: z.string().nullable(),
  experiences: z.array(experienceSchema),
  educations: z.array(educationSchema),
});
export type TalentProfile = z.infer<typeof talentProfileSchema>;

export const sentInvitationSchema = z.object({
  id,
  jobId: id,
  jobTitle: z.string(),
  candidatePublicId: z.uuid(),
  status: z.enum(INVITATION_STATUSES),
  message: z.string().nullable(),
  createdAt: instant,
  respondedAt: instant.nullable(),
  /** Set once the candidate applied: the way to their name. */
  applicationId: id.nullable(),
});
export type SentInvitation = z.infer<typeof sentInvitationSchema>;

export const myInvitationSchema = z.object({
  id,
  job: jobReferenceSchema,
  message: z.string().nullable(),
  status: z.enum(INVITATION_STATUSES),
  createdAt: instant,
  respondedAt: instant.nullable(),
});
export type MyInvitation = z.infer<typeof myInvitationSchema>;

// ---- Errors -------------------------------------------------------------------------------------------

/** RFC 9457 "problem details", the one error format the backend uses. */
export const problemSchema = z.object({
  title: z.string().optional(),
  status: z.number(),
  detail: z.string().optional(),
  errors: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
});
export type Problem = z.infer<typeof problemSchema>;
