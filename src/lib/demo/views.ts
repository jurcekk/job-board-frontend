import type {
  ApplicationDetails,
  CompanyProfile,
  CompanySummary,
  Education,
  Experience,
  FileInfo,
  HiringCompany,
  Job,
  JobReference,
  JobSummary,
  MyApplication,
  MyInvitation,
  OwnJob,
  Page,
  SentInvitation,
  TalentProfile,
  TalentSummary,
  UserProfile,
} from "@/lib/api/schemas";
import type { ApplicationRow, CompanyRow, DemoDb, FileRow, InvitationRow, JobRow, UserRow } from "@/lib/demo/types";

/** Rows → what the API sends, like the `from(entity)` methods of the backend's response records. */

const byName = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" });
const byStartNewestFirst = <T extends Experience | Education>(a: T, b: T) =>
  b.startDate.localeCompare(a.startDate) || b.id - a.id;

export const companyOf = (db: DemoDb, id: number): CompanyRow => db.companies.find((row) => row.accountId === id)!;
export const userOf = (db: DemoDb, id: number): UserRow => db.users.find((row) => row.accountId === id)!;
export const jobOf = (db: DemoDb, id: number): JobRow => db.jobs.find((row) => row.id === id)!;
export const fileOf = (db: DemoDb, id: number): FileRow => db.files.find((row) => row.id === id)!;
const emailOf = (db: DemoDb, id: number): string => db.accounts.find((row) => row.id === id)!.email;

export function fileInfo({ filename, contentType, sizeBytes, uploadedAt }: FileRow): FileInfo {
  return { filename, contentType, sizeBytes, uploadedAt };
}

export function companySummary(db: DemoDb, company: CompanyRow): CompanySummary {
  // The backend sends an address; the demo sends the picture itself, which works in an <img> just the same.
  const logoUrl = company.logoFileId ? fileOf(db, company.logoFileId).dataUrl : null;
  return { id: company.accountId, name: company.name, logoUrl };
}

export function companyProfile(db: DemoDb, company: CompanyRow): CompanyProfile {
  const { description, websiteUrl, companySize, city, country } = company;
  return {
    ...companySummary(db, company),
    email: emailOf(db, company.accountId),
    description, websiteUrl, companySize, city, country,
    industry: db.industries.find(({ id }) => id === company.industryId) ?? null,
  };
}

export function jobSummary(db: DemoDb, job: JobRow): JobSummary {
  const { id, title, workMode, employmentType, experienceLevel, salary, city, country, status, expirationDate, publishedAt } = job;
  return {
    id, title, workMode, employmentType, experienceLevel, salary, city, country, status, expirationDate, publishedAt,
    company: companySummary(db, companyOf(db, job.companyId)),
    category: db.categories.find((category) => category.id === job.categoryId)!,
  };
}

/** A company's own job, with its applicants counted like the backend does: withdrawn ones don't count. */
export function ownJob(db: DemoDb, job: JobRow): OwnJob {
  const applications = db.applications.filter((row) => row.jobId === job.id && row.status !== "WITHDRAWN");
  return {
    ...jobSummary(db, job),
    applicantCount: applications.length,
    newApplicantCount: applications.filter((row) => row.status === "APPLIED").length,
  };
}

export function hiringCompany(db: DemoDb, company: CompanyRow, openJobs: number): HiringCompany {
  const { city, country } = company;
  return {
    ...companySummary(db, company),
    industry: db.industries.find(({ id }) => id === company.industryId) ?? null,
    city, country, openJobs,
  };
}

export function jobView(db: DemoDb, job: JobRow): Job {
  const { description, createdAt, updatedAt } = job;
  return { ...jobSummary(db, job), description, skills: [...job.skills].sort(byName), createdAt, updatedAt };
}

export function jobReference(db: DemoDb, job: JobRow): JobReference {
  const company = companySummary(db, companyOf(db, job.companyId));
  return job.deletedAt
    ? { id: null, title: null, company, removed: true }
    : { id: job.id, title: job.title, company, removed: false };
}

export function userProfile(db: DemoDb, user: UserRow): UserProfile {
  const { accountId, publicId: _publicId, cvFileId, ...profile } = user;
  return {
    ...profile,
    id: accountId,
    email: emailOf(db, accountId),
    skills: [...user.skills].sort(byName),
    experiences: [...user.experiences].sort(byStartNewestFirst),
    educations: [...user.educations].sort(byStartNewestFirst),
    cv: cvFileId ? fileInfo(fileOf(db, cvFileId)) : null,
  };
}

export function myApplication(db: DemoDb, application: ApplicationRow): MyApplication {
  const { id, status, coverLetter, appliedAt, updatedAt } = application;
  return {
    id, status, coverLetter, appliedAt, updatedAt,
    job: jobReference(db, jobOf(db, application.jobId)),
    cv: fileInfo(fileOf(db, application.cvFileId)),
  };
}

export function applicationDetails(db: DemoDb, application: ApplicationRow): ApplicationDetails {
  const { id, jobId, coverLetter, status, appliedAt, reviewedAt, updatedAt } = application;
  const { accountId, firstName, lastName, phone, headline, city, country } = userOf(db, application.userId);
  return {
    id, jobId, coverLetter, status, appliedAt, reviewedAt, updatedAt,
    jobTitle: jobOf(db, jobId).title,
    applicant: { firstName, lastName, email: emailOf(db, accountId), phone, headline, city, country },
    cv: fileInfo(fileOf(db, application.cvFileId)),
    cvUrl: `/api/v1/applications/${id}/cv`,
  };
}

/** Anonymous on purpose: no name, email, phone or CV. */
export function talentSummary({ publicId, headline, city, country, skills }: UserRow): TalentSummary {
  return { publicId, headline, city, country, skills: [...skills].sort(byName) };
}

export function talentProfile(user: UserRow): TalentProfile {
  return {
    ...talentSummary(user),
    bio: user.bio,
    experiences: [...user.experiences].sort(byStartNewestFirst),
    educations: [...user.educations].sort(byStartNewestFirst),
  };
}

export function myInvitation(db: DemoDb, invitation: InvitationRow): MyInvitation {
  const { id, message, status, createdAt, respondedAt } = invitation;
  return { id, message, status, createdAt, respondedAt, job: jobReference(db, jobOf(db, invitation.jobId)) };
}

export function sentInvitation(db: DemoDb, invitation: InvitationRow): SentInvitation {
  const { id, jobId, message, status, createdAt, respondedAt } = invitation;
  const application =
    status === "APPLIED"
      ? db.applications.find((row) => row.jobId === jobId && row.userId === invitation.userId && row.status !== "WITHDRAWN")
      : undefined;
  return {
    id, jobId, message, status, createdAt, respondedAt,
    jobTitle: jobOf(db, jobId).title,
    candidatePublicId: userOf(db, invitation.userId).publicId,
    applicationId: application?.id ?? null,
  };
}

export function pageOf<R, T>(rows: R[], query: URLSearchParams, view: (row: R) => T): Page<T> {
  const page = Number(query.get("page") ?? 0);
  const size = Number(query.get("size") ?? 20);
  return {
    content: rows.slice(page * size, (page + 1) * size).map(view),
    page, size, totalElements: rows.length, totalPages: Math.ceil(rows.length / size),
  };
}
