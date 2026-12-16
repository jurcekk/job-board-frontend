import type {
  ApplicationStatus,
  CompanySize,
  Education,
  EmploymentType,
  Experience,
  ExperienceLevel,
  InvitationStatus,
  JobStatus,
  ReferenceItem,
  Role,
  Salary,
  WorkMode,
} from "@/lib/api/schemas";

/** The demo's "database": the backend's tables as plain lists, small enough for the browser's localStorage. */
export interface DemoDb {
  version: number;
  /** The day the sample data was made; its dates are relative to it. */
  seededOn: string;
  nextId: number;
  accounts: AccountRow[];
  users: UserRow[];
  companies: CompanyRow[];
  jobs: JobRow[];
  applications: ApplicationRow[];
  savedJobs: { userId: number; jobId: number; savedAt: string }[];
  invitations: InvitationRow[];
  files: FileRow[];
  emails: DemoEmail[];
  /** Logins, like the backend's login_sessions table. */
  sessions: DemoSession[];
  categories: ReferenceItem[];
  industries: ReferenceItem[];
  skills: ReferenceItem[];
}

/** One login. The access token lasts 15 minutes; the refresh token renews it, once each. */
export interface DemoSession {
  id: number;
  accountId: number;
  access: string;
  accessExpiresAt: string;
  refresh: string;
  previousRefresh: string | null;
  endedAt: string | null;
}

/**
 * The browser's login cookies. The real ones are httpOnly, so the app never reads them; the demo keeps them
 * apart from the app's own storage, and only the demo "backend" (server.ts) touches them.
 */
export interface DemoCookies {
  access: string | null;
  refresh: string | null;
}

export interface AccountRow {
  id: number;
  email: string;
  passwordHash: string;
  role: Role;
  emailVerified: boolean;
  deletedAt: string | null;
}

export interface UserRow {
  accountId: number;
  publicId: string;
  firstName: string;
  lastName: string;
  headline: string | null;
  bio: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  profilePublic: boolean;
  skills: string[];
  experiences: Experience[];
  educations: Education[];
  cvFileId: number | null;
}

export interface CompanyRow {
  accountId: number;
  name: string;
  description: string | null;
  websiteUrl: string | null;
  industryId: number | null;
  companySize: CompanySize | null;
  city: string | null;
  country: string | null;
  logoFileId: number | null;
  deletedAt: string | null;
}

export interface JobRow {
  id: number;
  companyId: number;
  title: string;
  description: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  categoryId: number;
  skills: string[];
  salary: Salary;
  city: string | null;
  country: string;
  status: JobStatus;
  expirationDate: string;
  publishedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationRow {
  id: number;
  jobId: number;
  userId: number;
  cvFileId: number;
  coverLetter: string | null;
  status: ApplicationStatus;
  appliedAt: string;
  reviewedAt: string | null;
  updatedAt: string;
}

export interface InvitationRow {
  id: number;
  jobId: number;
  userId: number;
  message: string | null;
  status: InvitationStatus;
  createdAt: string;
  respondedAt: string | null;
}

export interface FileRow {
  id: number;
  ownerId: number;
  filename: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
  /** "data:image/png;base64,..."; null for sample files and for uploads too large to keep in the browser. */
  dataUrl: string | null;
}

/** What the backend would send by email. The demo shows it on the page instead. */
export interface DemoEmail {
  to: string;
  kind: "EMAIL_VERIFICATION" | "PASSWORD_RESET";
  token: string;
  sentAt: string;
  used: boolean;
}
