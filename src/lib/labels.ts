import type {
  ApplicationStatus,
  CompanySize,
  EmploymentType,
  ExperienceLevel,
  InvitationStatus,
  JobStatus,
  JobSort,
  SalaryPeriod,
  WorkMode,
} from "@/lib/api/schemas";

/** Every enum of the API in words anyone understands. Nothing else in the app may show a raw enum value. */

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ON_SITE: "At the workplace",
  HYBRID: "Partly from home",
  REMOTE: "Work from home",
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  TEMPORARY: "Temporary",
  INTERNSHIP: "Internship",
};

export const EXPERIENCE_LEVEL_LABELS: Record<ExperienceLevel, string> = {
  ENTRY: "Entry level",
  JUNIOR: "Some experience",
  MID: "Experienced",
  SENIOR: "Very experienced",
  LEAD: "Leads a team",
};

export const SALARY_PERIOD_LABELS: Record<SalaryPeriod, string> = {
  HOUR: "per hour",
  MONTH: "per month",
  YEAR: "per year",
};

export const JOB_SORT_LABELS: Record<JobSort, string> = {
  NEWEST: "Newest first",
  SALARY: "Highest pay first",
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Open",
  CLOSED: "Closed",
};

/** As the job seeker reads it. */
export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  APPLIED: "Sent",
  REVIEWED: "Seen by the company",
  ACCEPTED: "Accepted",
  REJECTED: "Not selected",
  WITHDRAWN: "Withdrawn",
};

/** As the company reads it. */
export const APPLICANT_STATUS_LABELS: Record<ApplicationStatus, string> = {
  APPLIED: "New",
  REVIEWED: "Opened",
  ACCEPTED: "Accepted",
  REJECTED: "Not selected",
  WITHDRAWN: "Withdrawn",
};

export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
  PENDING: "Waiting for an answer",
  APPLIED: "Applied",
  DECLINED: "Declined",
};

export const COMPANY_SIZE_LABELS: Record<CompanySize, string> = {
  S_1_10: "1–10 people",
  S_11_50: "11–50 people",
  S_51_200: "51–200 people",
  S_201_500: "201–500 people",
  S_501_1000: "501–1,000 people",
  S_1000_PLUS: "More than 1,000 people",
};
