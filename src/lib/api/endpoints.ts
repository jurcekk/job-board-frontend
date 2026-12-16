import { z } from "zod";
import { apiDownload, apiFetch } from "@/lib/api/client";
import type {
  ApplyRequest,
  ChangePasswordRequest,
  CompanyProfileRequest,
  Decision,
  EducationRequest,
  ExperienceRequest,
  InviteRequest,
  JobRequest,
  LoginRequest,
  RegisterCompanyRequest,
  RegisterUserRequest,
  ResetPasswordRequest,
  UserProfileRequest,
} from "@/lib/api/requests";
import {
  accountSchema,
  applicantSummarySchema,
  applicationDetailsSchema,
  companyPageSchema,
  companyProfileSchema,
  hiringCompanySchema,
  educationSchema,
  experienceSchema,
  fileInfoSchema,
  jobSchema,
  jobSummarySchema,
  loginResponseSchema,
  myApplicationSchema,
  myInvitationSchema,
  ownJobSchema,
  pageOf,
  referenceItemSchema,
  savedJobSchema,
  sentInvitationSchema,
  talentProfileSchema,
  talentSummarySchema,
  userProfileSchema,
  type EmploymentType,
  type ExperienceLevel,
  type JobSort,
  type SalaryPeriod,
  type WorkMode,
} from "@/lib/api/schemas";

export interface CompanySearch {
  /** Part of the name. */
  q?: string;
  page?: number;
  /** At most 50. */
  size?: number;
}

export interface JobSearch {
  q?: string;
  country?: string;
  city?: string;
  workMode?: WorkMode;
  employmentType?: EmploymentType;
  experienceLevel?: ExperienceLevel;
  categoryId?: number;
  /** The job needs all of them. */
  skills?: string[];
  /** Always together with salaryPeriod. */
  minSalary?: number;
  salaryPeriod?: SalaryPeriod;
  companyId?: number;
  page?: number;
  size?: number;
  sort?: JobSort;
}

export interface TalentSearch {
  q?: string;
  skills?: string[];
  country?: string;
  city?: string;
  page?: number;
  size?: number;
}

function upload(file: File): FormData {
  const form = new FormData();
  form.append("file", file);
  return form;
}

/** The whole backend API as functions, one per endpoint, grouped by who uses them. */
export const api = {
  // ---- Anyone ---------------------------------------------------------------------------------------
  searchJobs: (search: JobSearch, signal?: AbortSignal) =>
    apiFetch("/jobs", { query: { ...search }, schema: pageOf(jobSummarySchema), signal }),
  job: (id: number, signal?: AbortSignal) => apiFetch(`/jobs/${id}`, { schema: jobSchema, signal }),
  company: (id: number, signal?: AbortSignal) => apiFetch(`/companies/${id}`, { schema: companyPageSchema, signal }),
  companyJobs: (id: number, signal?: AbortSignal) =>
    apiFetch(`/companies/${id}/jobs`, { schema: z.array(jobSummarySchema), signal }),
  /** Companies with open jobs, most open jobs first. */
  hiringCompanies: (search: CompanySearch, signal?: AbortSignal) =>
    apiFetch("/companies", { query: { ...search }, schema: pageOf(hiringCompanySchema), signal }),
  categories: () => apiFetch("/categories", { schema: z.array(referenceItemSchema) }),
  industries: () => apiFetch("/industries", { schema: z.array(referenceItemSchema) }),
  skills: (q: string, signal?: AbortSignal) =>
    apiFetch("/skills", { query: { q }, schema: z.array(referenceItemSchema), signal }),

  // ---- Accounts -------------------------------------------------------------------------------------
  /** Logs in (the backend sets the login cookies) and returns who that is. */
  login: async (body: LoginRequest) => {
    await apiFetch("/auth/login", { method: "POST", body, schema: loginResponseSchema });
    return apiFetch("/account", { schema: accountSchema });
  },
  /** Ends the login on the backend and deletes its cookies. */
  logout: () => apiFetch("/auth/logout", { method: "POST", keepalive: true }),
  account: () => apiFetch("/account", { schema: accountSchema }),
  registerUser: (body: RegisterUserRequest) =>
    apiFetch("/auth/register/user", { method: "POST", body, schema: accountSchema }),
  registerCompany: (body: RegisterCompanyRequest) =>
    apiFetch("/auth/register/company", { method: "POST", body, schema: accountSchema }),
  verifyEmail: (token: string) => apiFetch("/auth/verify-email", { method: "POST", body: { token } }),
  resendVerification: (email: string) => apiFetch("/auth/resend-verification", { method: "POST", body: { email } }),
  forgotPassword: (email: string) => apiFetch("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (body: ResetPasswordRequest) => apiFetch("/auth/reset-password", { method: "POST", body }),
  changePassword: (body: ChangePasswordRequest) => apiFetch("/account/password", { method: "PUT", body }),
  deleteAccount: (password: string) => apiFetch("/account", { method: "DELETE", body: { password } }),

  // ---- Job seekers ----------------------------------------------------------------------------------
  myProfile: () => apiFetch("/users/me", { schema: userProfileSchema }),
  updateMyProfile: (body: UserProfileRequest) =>
    apiFetch("/users/me", { method: "PUT", body, schema: userProfileSchema }),
  updateMySkills: (skills: string[]) =>
    apiFetch("/users/me/skills", { method: "PUT", body: { skills }, schema: userProfileSchema }),
  addExperience: (body: ExperienceRequest) =>
    apiFetch("/users/me/experiences", { method: "POST", body, schema: experienceSchema }),
  updateExperience: (id: number, body: ExperienceRequest) =>
    apiFetch(`/users/me/experiences/${id}`, { method: "PUT", body, schema: experienceSchema }),
  deleteExperience: (id: number) => apiFetch(`/users/me/experiences/${id}`, { method: "DELETE" }),
  addEducation: (body: EducationRequest) =>
    apiFetch("/users/me/educations", { method: "POST", body, schema: educationSchema }),
  updateEducation: (id: number, body: EducationRequest) =>
    apiFetch(`/users/me/educations/${id}`, { method: "PUT", body, schema: educationSchema }),
  deleteEducation: (id: number) => apiFetch(`/users/me/educations/${id}`, { method: "DELETE" }),
  uploadCv: (file: File) => apiFetch("/users/me/cv", { method: "PUT", body: upload(file), schema: fileInfoSchema }),
  downloadMyCv: () => apiDownload("/users/me/cv"),
  deleteMyCv: () => apiFetch("/users/me/cv", { method: "DELETE" }),
  apply: (jobId: number, body: ApplyRequest) =>
    apiFetch(`/jobs/${jobId}/applications`, { method: "POST", body, schema: myApplicationSchema }),
  myApplications: () => apiFetch("/users/me/applications", { schema: z.array(myApplicationSchema) }),
  withdraw: (applicationId: number) =>
    apiFetch(`/applications/${applicationId}/withdraw`, { method: "POST", schema: myApplicationSchema }),
  savedJobs: () => apiFetch("/users/me/saved-jobs", { schema: z.array(savedJobSchema) }),
  saveJob: (jobId: number) => apiFetch(`/users/me/saved-jobs/${jobId}`, { method: "PUT" }),
  unsaveJob: (jobId: number) => apiFetch(`/users/me/saved-jobs/${jobId}`, { method: "DELETE" }),
  myInvitations: () => apiFetch("/users/me/invitations", { schema: z.array(myInvitationSchema) }),
  declineInvitation: (id: number) =>
    apiFetch(`/users/me/invitations/${id}/decline`, { method: "POST", schema: myInvitationSchema }),

  // ---- Companies ------------------------------------------------------------------------------------
  myCompany: () => apiFetch("/companies/me", { schema: companyProfileSchema }),
  updateMyCompany: (body: CompanyProfileRequest) =>
    apiFetch("/companies/me", { method: "PUT", body, schema: companyProfileSchema }),
  uploadLogo: (file: File) =>
    apiFetch("/companies/me/logo", { method: "PUT", body: upload(file), schema: fileInfoSchema }),
  deleteLogo: () => apiFetch("/companies/me/logo", { method: "DELETE" }),
  myJobs: () => apiFetch("/companies/me/jobs", { schema: z.array(ownJobSchema) }),
  createJob: (body: JobRequest) => apiFetch("/jobs", { method: "POST", body, schema: jobSchema }),
  updateJob: (id: number, body: JobRequest) => apiFetch(`/jobs/${id}`, { method: "PUT", body, schema: jobSchema }),
  publishJob: (id: number) => apiFetch(`/jobs/${id}/publish`, { method: "POST", schema: jobSchema }),
  closeJob: (id: number) => apiFetch(`/jobs/${id}/close`, { method: "POST", schema: jobSchema }),
  deleteJob: (id: number) => apiFetch(`/jobs/${id}`, { method: "DELETE" }),
  applicants: (jobId: number) =>
    apiFetch(`/jobs/${jobId}/applications`, { schema: z.array(applicantSummarySchema) }),
  /** Careful: opening an application tells the applicant it was seen. Never load this ahead of time. */
  openApplication: (id: number) => apiFetch(`/applications/${id}`, { schema: applicationDetailsSchema }),
  decide: (id: number, status: Decision) =>
    apiFetch(`/applications/${id}/status`, { method: "PATCH", body: { status }, schema: applicationDetailsSchema }),
  downloadApplicationCv: (id: number) => apiDownload(`/applications/${id}/cv`),
  searchTalent: (search: TalentSearch, signal?: AbortSignal) =>
    apiFetch("/talent", { query: { ...search }, schema: pageOf(talentSummarySchema), signal }),
  talent: (publicId: string) => apiFetch(`/talent/${publicId}`, { schema: talentProfileSchema }),
  invite: (publicId: string, body: InviteRequest) =>
    apiFetch(`/talent/${publicId}/invitations`, { method: "POST", body, schema: sentInvitationSchema }),
  sentInvitations: () => apiFetch("/companies/me/invitations", { schema: z.array(sentInvitationSchema) }),
};
