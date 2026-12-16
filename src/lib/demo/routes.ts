import {
  applyRequest,
  changePasswordRequest,
  companyProfileRequest,
  deleteAccountRequest,
  educationRequest,
  emailRequest,
  experienceRequest,
  expirationDateProblem,
  decisionRequest,
  inviteRequest,
  jobRequest,
  loginRequest,
  MAX_DAYS_OPEN,
  registerCompanyRequest,
  registerUserRequest,
  resetPasswordRequest,
  skillsRequest,
  tokenRequest,
  userProfileRequest,
  type JobRequest,
} from "@/lib/api/requests";
import type { Role, SalaryPeriod } from "@/lib/api/schemas";
import { isCountryCode } from "@/lib/countries";
import { addDays, marketDay } from "@/lib/dates";
import { CV, downloadResponse, LOGO, storeFile } from "@/lib/demo/files";
import {
  ACCESS_LIFETIME_SECONDS,
  DemoProblem,
  parseBody,
  renewSession,
  startSession,
  type Context,
  type Route,
} from "@/lib/demo/http";
import { demoHash } from "@/lib/demo/seed";
import type { AccountRow, ApplicationRow, DemoDb, DemoEmail, JobRow, UserRow } from "@/lib/demo/types";
import * as view from "@/lib/demo/views";

/**
 * The backend's rules, endpoint by endpoint, with its own error messages. When a rule changes in the
 * Java services, change it here too.
 */

const DAILY_INVITATIONS = 20;
const MAX_HISTORY_ENTRIES = 50;
const PER_YEAR: Record<SalaryPeriod, number> = { HOUR: 2080, MONTH: 12, YEAR: 1 };

// ---- Helpers ------------------------------------------------------------------------------------------

/** Compares text like the database does: "wisla" finds "Wisła"-style accents and any case. */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const contains = (text: string | null, part: string) => text !== null && fold(text).includes(fold(part));
const sameText = (a: string | null, b: string) => a !== null && fold(a) === fold(b);

const newToken = () =>
  Array.from({ length: 32 }, () => Math.floor(Math.random() * 36).toString(36)).join("");

function required<T>(row: T | undefined, message: string): T {
  if (row === undefined) throw new DemoProblem(404, message);
  return row;
}

const isPublic = (job: JobRow, now: Date) =>
  job.status === "PUBLISHED" && !job.deletedAt && job.expirationDate >= marketDay(now);

const byPublishedNewestFirst = (a: JobRow, b: JobRow) =>
  (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") || b.id - a.id;

/** The caller's account. The route's access rule has already made sure there is one. */
const caller = ({ account }: Context): AccountRow => account!;
const callerUser = (context: Context): UserRow => view.userOf(context.db, caller(context).id);
const callerCompany = (context: Context) => view.companyOf(context.db, caller(context).id);

function ownJob(context: Context, id = Number(context.params.id)): JobRow {
  const companyId = caller(context).id;
  return required(context.db.jobs.find((job) => job.id === id && job.companyId === companyId && !job.deletedAt), "Job not found.");
}

function publicJob({ db, now }: Context, id: number, message = "Job not found."): JobRow {
  return required(db.jobs.find((job) => job.id === id && isPublic(job, now)), message);
}

/** An application as its company may see it: not withdrawn, and the job is theirs and not removed. */
function receivedApplication(context: Context): ApplicationRow {
  const { db, params } = context;
  return required(
    db.applications.find((row) => {
      const job = view.jobOf(db, row.jobId);
      return row.id === Number(params.id) && job.companyId === caller(context).id && !job.deletedAt && row.status !== "WITHDRAWN";
    }),
    "Application not found.",
  );
}

/** Finds or creates each skill; "java" becomes the existing "Java". */
function canonicalSkills(db: DemoDb, names: string[]): string[] {
  const result = names.map((raw) => {
    const name = raw.trim().replace(/\s+/g, " ");
    const known = db.skills.find((skill) => skill.name.toLowerCase() === name.toLowerCase());
    if (known) return known.name;
    db.skills.push({ id: db.nextId++, name });
    return name;
  });
  return [...new Set(result)];
}

function sendEmail({ db, now }: Context, to: string, kind: DemoEmail["kind"]) {
  // A new link replaces the unused old one.
  db.emails = db.emails.filter((email) => email.to !== to || email.kind !== kind || email.used);
  db.emails.push({ to, kind, token: newToken(), sentAt: now.toISOString(), used: false });
}

const LINK_HOURS: Record<DemoEmail["kind"], number> = { EMAIL_VERIFICATION: 24, PASSWORD_RESET: 1 };

function useEmailLink({ db, now }: Context, token: string, kind: DemoEmail["kind"]): AccountRow {
  const email = db.emails.find((row) => row.token === token && row.kind === kind);
  const age = email ? now.getTime() - Date.parse(email.sentAt) : Infinity;
  const account = db.accounts.find((row) => row.email === email?.to && !row.deletedAt);
  if (!email || email.used || !account || age > LINK_HOURS[kind] * 3_600_000) {
    throw new DemoProblem(400, "This link is invalid, has expired or has already been used.");
  }
  email.used = true;
  return account;
}

function createAccount(context: Context, rawEmail: string, password: string, role: Role): AccountRow {
  const { db } = context;
  const email = rawEmail.toLowerCase();
  if (db.accounts.some((account) => account.email === email)) {
    throw new DemoProblem(409, "An account with this email already exists.");
  }
  const account: AccountRow = {
    id: db.nextId++, email, passwordHash: demoHash(password), role, emailVerified: false, deletedAt: null,
  };
  db.accounts.push(account);
  sendEmail(context, email, "EMAIL_VERIFICATION");
  return account;
}

const accountView = ({ id, email, role, emailVerified }: AccountRow) => ({ id, email, role, emailVerified });

// ---- Anyone -------------------------------------------------------------------------------------------

function searchJobs({ db, query, now }: Context) {
  const text = (name: string) => query.get(name)?.trim() || null;
  const q = text("q");
  const country = text("country")?.toUpperCase() ?? null;
  const city = text("city");
  const skills = query.getAll("skills").map((skill) => skill.trim().toLowerCase());
  const minSalary = text("minSalary");
  const period = text("salaryPeriod") as SalaryPeriod | null;
  if (country && !isCountryCode(country)) {
    throw new DemoProblem(400, "One or more fields are invalid.", [
      { field: "country", message: "must be the two-letter code of an EU country, e.g. DE" },
    ]);
  }
  if (minSalary && !period) {
    throw new DemoProblem(400, "Send salaryPeriod (HOUR, MONTH or YEAR) together with minSalary.");
  }
  const perYear = (job: JobRow) => job.salary.max * PER_YEAR[job.salary.period];
  const is = (name: string, value: string | number) => !query.get(name) || query.get(name) === String(value);

  const found = db.jobs.filter(
    (job) =>
      isPublic(job, now) &&
      (!q || contains(job.title, q) || contains(job.description, q)) &&
      (!country || job.country === country) &&
      (!city || sameText(job.city, city)) &&
      is("workMode", job.workMode) &&
      is("employmentType", job.employmentType) &&
      is("experienceLevel", job.experienceLevel) &&
      is("categoryId", job.categoryId) &&
      is("companyId", job.companyId) &&
      skills.every((skill) => job.skills.some((own) => own.toLowerCase() === skill)) &&
      (!minSalary || perYear(job) >= Number(minSalary) * PER_YEAR[period!]),
  );
  found.sort(
    query.get("sort") === "SALARY"
      ? (a, b) => perYear(b) - perYear(a) || byPublishedNewestFirst(a, b)
      : byPublishedNewestFirst,
  );
  return view.pageOf(found, query, (job) => view.jobSummary(db, job));
}

function getJob(context: Context) {
  const { db, now, params, account } = context;
  const job = db.jobs.find(
    (row) => row.id === Number(params.id) && (isPublic(row, now) || (row.companyId === account?.id && !row.deletedAt)),
  );
  return view.jobView(db, required(job, "Job not found."));
}

function getCompany({ db, params }: Context) {
  const company = db.companies.find((row) => row.accountId === Number(params.id) && !row.deletedAt);
  return required(company, "Company not found.");
}

const publicRoutes: Route[] = [
  ["GET", "/jobs", "public", searchJobs],
  ["GET", "/jobs/{id}", "public", getJob],
  ["GET", "/companies", "public", ({ db, query, now }) => {
    const q = query.get("q")?.trim().toLowerCase() ?? "";
    const size = Number(query.get("size") ?? 20);
    if (q.length > 100 || !Number.isInteger(size) || size < 1 || size > 50) {
      throw new DemoProblem(400, "One or more fields are invalid.", [
        q.length > 100 ? { field: "q", message: "size must be between 0 and 100" } : { field: "size", message: "must be between 1 and 50" },
      ]);
    }
    // Like the backend: companies with open jobs, most open jobs first, then by name.
    const hiring = db.companies
      .filter((company) => !company.deletedAt && company.name.toLowerCase().includes(q))
      .map((company) => ({
        company,
        openJobs: db.jobs.filter((job) => job.companyId === company.accountId && isPublic(job, now)).length,
      }))
      .filter(({ openJobs }) => openJobs > 0)
      .sort((a, b) => b.openJobs - a.openJobs || a.company.name.localeCompare(b.company.name));
    return view.pageOf(hiring, query, ({ company, openJobs }) => view.hiringCompany(db, company, openJobs));
  }],
  ["GET", "/companies/{id}", "public", (context) => {
    const { email: _email, ...page } = view.companyProfile(context.db, getCompany(context));
    return page;
  }],
  ["GET", "/companies/{id}/jobs", "public", (context) => {
    const { db, now } = context;
    const { accountId } = getCompany(context);
    return db.jobs
      .filter((job) => job.companyId === accountId && isPublic(job, now))
      .sort(byPublishedNewestFirst)
      .map((job) => view.jobSummary(db, job));
  }],
  ["GET", "/categories", "public", ({ db }) => [...db.categories].sort((a, b) => a.name.localeCompare(b.name))],
  ["GET", "/industries", "public", ({ db }) => [...db.industries].sort((a, b) => a.name.localeCompare(b.name))],
  ["GET", "/skills", "public", ({ db, query }) => {
    const start = (query.get("q") ?? "").trim().toLowerCase();
    return db.skills
      .filter((skill) => skill.name.toLowerCase().startsWith(start))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 20);
  }],
];

// ---- Accounts -----------------------------------------------------------------------------------------

const accountRoutes: Route[] = [
  ["POST", "/auth/register/user", "public", (context) => {
    const { email, password, firstName, lastName } = parseBody(registerUserRequest, context.body);
    const account = createAccount(context, email, password, "USER");
    context.db.users.push({
      accountId: account.id, publicId: crypto.randomUUID?.() ?? `00000000-0000-4000-8000-${String(account.id).padStart(12, "0")}`,
      firstName, lastName, headline: null, bio: null, phone: null, city: null, country: null, profilePublic: false,
      skills: [], experiences: [], educations: [], cvFileId: null,
    });
    return accountView(account);
  }],
  ["POST", "/auth/register/company", "public", (context) => {
    const { email, password, name } = parseBody(registerCompanyRequest, context.body);
    const account = createAccount(context, email, password, "COMPANY");
    context.db.companies.push({
      accountId: account.id, name, description: null, websiteUrl: null, industryId: null, companySize: null,
      city: null, country: null, logoFileId: null, deletedAt: null,
    });
    return accountView(account);
  }],
  ["POST", "/auth/login", "public", ({ db, body, now, cookies }) => {
    const { email, password } = parseBody(loginRequest, body);
    const account = db.accounts.find((row) => row.email === email.toLowerCase() && !row.deletedAt);
    if (!account || account.passwordHash !== demoHash(password)) {
      throw new DemoProblem(401, "Wrong email or password.");
    }
    if (!account.emailVerified) {
      throw new DemoProblem(403, "Verify your email address before logging in. If the link has expired, ask for a new one.");
    }
    const session = startSession(db, account, now, cookies);
    return { accessToken: session.access, tokenType: "Bearer", expiresIn: ACCESS_LIFETIME_SECONDS };
  }],
  ["POST", "/auth/refresh", "public", ({ db, now, cookies }) => {
    const current = cookies.refresh ? db.sessions.find((row) => row.refresh === cookies.refresh) : undefined;
    const account = db.accounts.find((row) => row.id === current?.accountId && !row.deletedAt);
    if (!current || !account || current.endedAt) {
      // An old refresh token again: someone may have a copy, so that login ends for everyone.
      const copied = cookies.refresh ? db.sessions.find((row) => row.previousRefresh === cookies.refresh) : undefined;
      if (copied) copied.endedAt ??= now.toISOString();
      Object.assign(cookies, { access: null, refresh: null });
      // Answered rather than thrown, so the ended login is saved (the backend's noRollbackFor).
      const detail = "Your login has ended. Log in again.";
      return Response.json({ title: "Unauthorized", status: 401, detail }, { status: 401 });
    }
    renewSession(current, now, cookies);
  }],
  ["POST", "/auth/logout", "public", ({ db, now, cookies }) => {
    const session = db.sessions.find((row) => cookies.refresh && (row.refresh === cookies.refresh || row.previousRefresh === cookies.refresh));
    if (session) session.endedAt ??= now.toISOString();
    Object.assign(cookies, { access: null, refresh: null });
  }],
  ["POST", "/auth/verify-email", "public", (context) => {
    useEmailLink(context, parseBody(tokenRequest, context.body).token, "EMAIL_VERIFICATION").emailVerified = true;
  }],
  ["POST", "/auth/resend-verification", "public", (context) => {
    const email = parseBody(emailRequest, context.body).email.toLowerCase();
    if (context.db.accounts.some((row) => row.email === email && !row.emailVerified)) {
      sendEmail(context, email, "EMAIL_VERIFICATION");
    }
  }],
  ["POST", "/auth/forgot-password", "public", (context) => {
    const email = parseBody(emailRequest, context.body).email.toLowerCase();
    if (context.db.accounts.some((row) => row.email === email && !row.deletedAt)) {
      sendEmail(context, email, "PASSWORD_RESET");
    }
  }],
  ["POST", "/auth/reset-password", "public", (context) => {
    const { token, newPassword } = parseBody(resetPasswordRequest, context.body);
    const account = useEmailLink(context, token, "PASSWORD_RESET");
    account.passwordHash = demoHash(newPassword);
    account.emailVerified = true;
    endSessions(context, account.id);
  }],
  ["GET", "/account", "login", (context) => accountView(caller(context))],
  ["PUT", "/account/password", "login", (context) => {
    const { currentPassword, newPassword } = parseBody(changePasswordRequest, context.body);
    const account = caller(context);
    if (account.passwordHash !== demoHash(currentPassword)) throw new DemoProblem(400, "The current password is wrong.");
    account.passwordHash = demoHash(newPassword);
    endSessions(context, account.id, context.session?.id); // other devices log in again, this one stays
  }],
  ["DELETE", "/account", "login", (context) => {
    const { password } = parseBody(deleteAccountRequest, context.body);
    const account = caller(context);
    if (account.passwordHash !== demoHash(password)) throw new DemoProblem(400, "The password is wrong.");
    endSessions(context, account.id);
    if (account.role === "USER") eraseUser(context.db, account.id);
    else closeCompany(context, account);
    Object.assign(context.cookies, { access: null, refresh: null });
  }],
];

/** Ends an account's logins, except the one to keep. */
function endSessions({ db, now }: Context, accountId: number, keepId?: number) {
  for (const session of db.sessions) {
    if (session.accountId === accountId && session.id !== keepId) session.endedAt ??= now.toISOString();
  }
}

/** Job seekers are erased completely. */
function eraseUser(db: DemoDb, id: number) {
  db.accounts = db.accounts.filter((row) => row.id !== id);
  db.users = db.users.filter((row) => row.accountId !== id);
  db.applications = db.applications.filter((row) => row.userId !== id);
  db.savedJobs = db.savedJobs.filter((row) => row.userId !== id);
  db.invitations = db.invitations.filter((row) => row.userId !== id);
  db.files = db.files.filter((row) => row.ownerId !== id);
}

/** Companies are hidden with all their jobs; applicants keep their history and see "Job removed". */
function closeCompany({ db, now }: Context, account: AccountRow) {
  const at = now.toISOString();
  Object.assign(view.companyOf(db, account.id), { deletedAt: at, logoFileId: null });
  for (const job of db.jobs) if (job.companyId === account.id) job.deletedAt ??= at;
  Object.assign(account, { deletedAt: at, email: `deleted-${account.id}@deleted.invalid`, passwordHash: "" });
}

// ---- Job seekers --------------------------------------------------------------------------------------

function apply(context: Context) {
  const { db, now } = context;
  const { coverLetter } = parseBody(applyRequest, context.body);
  const job = publicJob(context, Number(context.params.id));
  const user = callerUser(context);
  if (!user.cvFileId) throw new DemoProblem(409, "Upload your CV before applying.");

  const at = now.toISOString();
  const sent = { cvFileId: user.cvFileId, coverLetter, status: "APPLIED" as const, appliedAt: at, reviewedAt: null, updatedAt: at };
  let application = db.applications.find((row) => row.jobId === job.id && row.userId === user.accountId);
  if (!application) {
    application = { id: db.nextId++, jobId: job.id, userId: user.accountId, ...sent };
    db.applications.push(application);
  } else if (application.status === "WITHDRAWN") {
    Object.assign(application, sent); // applying again reuses the withdrawn one
  } else {
    throw new DemoProblem(409, "You've already applied to this job.");
  }
  const invitation = db.invitations.find(
    (row) => row.jobId === job.id && row.userId === user.accountId && row.status === "PENDING",
  );
  if (invitation) Object.assign(invitation, { status: "APPLIED", respondedAt: at });
  return view.myApplication(db, application);
}

function withdraw(context: Context) {
  const { db, params, now } = context;
  const application = required(
    db.applications.find((row) => row.id === Number(params.id) && row.userId === caller(context).id),
    "Application not found.",
  );
  if (application.status !== "APPLIED" && application.status !== "REVIEWED") {
    throw new DemoProblem(409, "Only an application that is still being considered can be withdrawn.");
  }
  Object.assign(application, { status: "WITHDRAWN", updatedAt: now.toISOString() });
  return view.myApplication(db, application);
}

/** Add, change and delete for work experience and education, which work the same way. */
function historyRoutes<K extends "experiences" | "educations">(
  list: K, name: string, read: (body: unknown) => Omit<UserRow[K][number], "id">,
): Route[] {
  const path = `/users/me/${list}`;
  const entries = (context: Context) => callerUser(context)[list] as { id: number }[];
  const find = (context: Context) =>
    required(entries(context).find((row) => row.id === Number(context.params.id)), `${name} ${context.params.id} not found.`);
  return [
    ["POST", path, "USER", (context) => {
      if (entries(context).length >= MAX_HISTORY_ENTRIES) {
        throw new DemoProblem(400, `You can add at most ${MAX_HISTORY_ENTRIES} ${name.toLowerCase()}s.`);
      }
      const entry = { id: context.db.nextId++, ...read(context.body) };
      entries(context).push(entry);
      return entry;
    }],
    ["PUT", `${path}/{id}`, "USER", (context) => Object.assign(find(context), read(context.body))],
    ["DELETE", `${path}/{id}`, "USER", (context) => {
      entries(context).splice(entries(context).indexOf(find(context)), 1);
    }],
  ];
}

const seekerRoutes: Route[] = [
  ["GET", "/users/me", "USER", (context) => view.userProfile(context.db, callerUser(context))],
  ["PUT", "/users/me", "USER", (context) => {
    const user = Object.assign(callerUser(context), parseBody(userProfileRequest, context.body));
    return view.userProfile(context.db, user);
  }],
  ["PUT", "/users/me/skills", "USER", (context) => {
    const user = callerUser(context);
    user.skills = canonicalSkills(context.db, parseBody(skillsRequest, context.body).skills);
    return view.userProfile(context.db, user);
  }],
  ...historyRoutes("experiences", "Work experience", (body) => parseBody(experienceRequest, body)),
  ...historyRoutes("educations", "Education", (body) => parseBody(educationRequest, body)),
  ["PUT", "/users/me/cv", "USER", async (context) => {
    const file = await storeFile(context.db, caller(context).id, context.body, CV, context.now);
    callerUser(context).cvFileId = file.id; // applications already sent keep the old one
    return view.fileInfo(file);
  }],
  ["GET", "/users/me/cv", "USER", (context) => {
    const { cvFileId } = callerUser(context);
    if (!cvFileId) throw new DemoProblem(404, "You haven't uploaded a CV.");
    return downloadResponse(view.fileOf(context.db, cvFileId));
  }],
  ["DELETE", "/users/me/cv", "USER", (context) => {
    callerUser(context).cvFileId = null;
  }],
  ["POST", "/jobs/{id}/applications", "USER", apply],
  ["GET", "/users/me/applications", "USER", (context) =>
    context.db.applications
      .filter((row) => row.userId === caller(context).id)
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt) || b.id - a.id)
      .map((row) => view.myApplication(context.db, row))],
  ["POST", "/applications/{id}/withdraw", "USER", withdraw],
  ["GET", "/users/me/saved-jobs", "USER", (context) =>
    context.db.savedJobs
      .filter((row) => row.userId === caller(context).id && !view.jobOf(context.db, row.jobId).deletedAt)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
      .map((row) => ({ job: view.jobSummary(context.db, view.jobOf(context.db, row.jobId)), savedAt: row.savedAt }))],
  ["PUT", "/users/me/saved-jobs/{id}", "USER", (context) => {
    const { db, now } = context;
    const job = publicJob(context, Number(context.params.id));
    const userId = caller(context).id;
    if (!db.savedJobs.some((row) => row.userId === userId && row.jobId === job.id)) {
      db.savedJobs.push({ userId, jobId: job.id, savedAt: now.toISOString() });
    }
  }],
  ["DELETE", "/users/me/saved-jobs/{id}", "USER", (context) => {
    const { db, params } = context;
    db.savedJobs = db.savedJobs.filter((row) => row.userId !== caller(context).id || row.jobId !== Number(params.id));
  }],
  ["GET", "/users/me/invitations", "USER", (context) =>
    context.db.invitations
      .filter((row) => row.userId === caller(context).id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
      .map((row) => view.myInvitation(context.db, row))],
  ["POST", "/users/me/invitations/{id}/decline", "USER", (context) => {
    const { db, params, now } = context;
    const invitation = required(
      db.invitations.find((row) => row.id === Number(params.id) && row.userId === caller(context).id),
      "Invitation not found.",
    );
    if (invitation.status !== "PENDING") throw new DemoProblem(409, "This invitation has already been answered.");
    Object.assign(invitation, { status: "DECLINED", respondedAt: now.toISOString() });
    return view.myInvitation(db, invitation);
  }],
];

// ---- Companies ----------------------------------------------------------------------------------------

function checkExpirationDate(date: string, now: Date, status: 400 | 409) {
  const today = marketDay(now);
  if (!expirationDateProblem(date, today)) return;
  const rule = `The expiration date must be between ${addDays(today, 1)} (tomorrow) and ${addDays(today, MAX_DAYS_OPEN)} (${MAX_DAYS_OPEN} days from today).`;
  throw new DemoProblem(status, status === 409 ? `Change the expiration date first. ${rule}` : rule);
}

function jobDetails(db: DemoDb, body: JobRequest) {
  if (!db.categories.some(({ id }) => id === body.categoryId)) {
    throw new DemoProblem(400, `Unknown category: ${body.categoryId}.`);
  }
  return { ...body, skills: canonicalSkills(db, body.skills) };
}

const companyRoutes: Route[] = [
  ["GET", "/companies/me", "COMPANY", (context) => view.companyProfile(context.db, callerCompany(context))],
  ["PUT", "/companies/me", "COMPANY", (context) => {
    const body = parseBody(companyProfileRequest, context.body);
    if (body.industryId !== null && !context.db.industries.some(({ id }) => id === body.industryId)) {
      throw new DemoProblem(400, `Unknown industry: ${body.industryId}.`);
    }
    return view.companyProfile(context.db, Object.assign(callerCompany(context), body));
  }],
  ["PUT", "/companies/me/logo", "COMPANY", async (context) => {
    const file = await storeFile(context.db, caller(context).id, context.body, LOGO, context.now);
    callerCompany(context).logoFileId = file.id;
    return view.fileInfo(file);
  }],
  ["DELETE", "/companies/me/logo", "COMPANY", (context) => {
    callerCompany(context).logoFileId = null;
  }],
  ["GET", "/companies/me/jobs", "COMPANY", (context) =>
    context.db.jobs
      .filter((job) => job.companyId === caller(context).id && !job.deletedAt)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
      .map((job) => view.ownJob(context.db, job))],
  ["POST", "/jobs", "COMPANY", (context) => {
    const { db, now } = context;
    const details = jobDetails(db, parseBody(jobRequest, context.body));
    checkExpirationDate(details.expirationDate, now, 400);
    const at = now.toISOString();
    const job: JobRow = {
      id: db.nextId++, companyId: caller(context).id, ...details, status: "DRAFT", publishedAt: null, deletedAt: null,
      createdAt: at, updatedAt: at,
    };
    db.jobs.push(job);
    return view.jobView(db, job);
  }],
  ["PUT", "/jobs/{id}", "COMPANY", (context) => {
    const job = ownJob(context);
    const details = jobDetails(context.db, parseBody(jobRequest, context.body));
    if (details.expirationDate !== job.expirationDate) checkExpirationDate(details.expirationDate, context.now, 400);
    Object.assign(job, details, { updatedAt: context.now.toISOString() });
    return view.jobView(context.db, job);
  }],
  ["POST", "/jobs/{id}/publish", "COMPANY", (context) => {
    const job = ownJob(context);
    const company = callerCompany(context);
    const at = context.now.toISOString();
    if (!company.country || !company.description) {
      throw new DemoProblem(409, "Add your company's country and description to its profile before publishing a job.");
    }
    checkExpirationDate(job.expirationDate, context.now, 409);
    if (job.status === "PUBLISHED") throw new DemoProblem(409, "This job is already published.");
    Object.assign(job, { status: "PUBLISHED", publishedAt: job.publishedAt ?? at, updatedAt: at });
    return view.jobView(context.db, job);
  }],
  ["POST", "/jobs/{id}/close", "COMPANY", (context) => {
    const job = ownJob(context);
    if (job.status !== "PUBLISHED") throw new DemoProblem(409, "Only a published job can be closed.");
    Object.assign(job, { status: "CLOSED", updatedAt: context.now.toISOString() });
    return view.jobView(context.db, job);
  }],
  ["DELETE", "/jobs/{id}", "COMPANY", (context) => {
    ownJob(context).deletedAt = context.now.toISOString();
  }],
  ["GET", "/jobs/{id}/applications", "COMPANY", (context) => {
    const { db } = context;
    const job = ownJob(context);
    return db.applications
      .filter((row) => row.jobId === job.id && row.status !== "WITHDRAWN")
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt) || b.id - a.id)
      .map(({ id, userId, status, appliedAt }) => {
        const { firstName, lastName, headline } = view.userOf(db, userId);
        return { id, firstName, lastName, headline, status, appliedAt };
      });
  }],
  ["GET", "/applications/{id}", "COMPANY", (context) => {
    const application = receivedApplication(context);
    markReviewed(application, context.now);
    return view.applicationDetails(context.db, application);
  }],
  ["PATCH", "/applications/{id}/status", "COMPANY", (context) => {
    const application = receivedApplication(context);
    const { status } = parseBody(decisionRequest, context.body);
    markReviewed(application, context.now);
    Object.assign(application, { status, updatedAt: context.now.toISOString() });
    return view.applicationDetails(context.db, application);
  }],
  ["GET", "/applications/{id}/cv", "login", (context) => {
    const { db, params } = context;
    const own = db.applications.find((row) => row.id === Number(params.id) && row.userId === caller(context).id);
    return downloadResponse(view.fileOf(db, (own ?? receivedApplication(context)).cvFileId));
  }],
];

/** Only the first time changes anything. */
function markReviewed(application: ApplicationRow, now: Date) {
  if (application.status !== "APPLIED") return;
  const at = now.toISOString();
  Object.assign(application, { status: "REVIEWED", reviewedAt: at, updatedAt: at });
}

// ---- Talent search --------------------------------------------------------------------------------------

function findTalent({ db, params }: Context): UserRow {
  return required(db.users.find((user) => user.publicId === params.publicId && user.profilePublic), "Profile not found.");
}

function invite(context: Context) {
  const { db, now } = context;
  const candidate = findTalent(context);
  const { jobId, message } = parseBody(inviteRequest, context.body);
  const companyId = caller(context).id;
  const job = publicJob(context, jobId, "Job not found among your public jobs.");
  if (job.companyId !== companyId) throw new DemoProblem(404, "Job not found among your public jobs.");
  if (db.invitations.some((row) => row.jobId === job.id && row.userId === candidate.accountId)) {
    throw new DemoProblem(409, "This candidate has already been invited to this job.");
  }
  const sentToday = db.invitations.filter(
    (row) => view.jobOf(db, row.jobId).companyId === companyId && marketDay(row.createdAt) === marketDay(now),
  );
  if (sentToday.length >= DAILY_INVITATIONS) {
    throw new DemoProblem(429, `You can send at most ${DAILY_INVITATIONS} invitations a day. Try again tomorrow.`);
  }
  const invitation = {
    id: db.nextId++, jobId: job.id, userId: candidate.accountId, message, status: "PENDING" as const,
    createdAt: now.toISOString(), respondedAt: null,
  };
  db.invitations.push(invitation);
  return view.sentInvitation(db, invitation);
}

const talentRoutes: Route[] = [
  ["GET", "/talent", "COMPANY", ({ db, query }) => {
    const text = (name: string) => query.get(name)?.trim() || null;
    const [q, country, city] = [text("q"), text("country")?.toUpperCase(), text("city")];
    const skills = query.getAll("skills").map((skill) => skill.trim().toLowerCase());
    const found = db.users
      .filter(
        (user) =>
          user.profilePublic &&
          (!q || contains(user.headline, q) || contains(user.bio, q)) &&
          (!country || user.country === country) &&
          (!city || sameText(user.city, city)) &&
          skills.every((skill) => user.skills.some((own) => own.toLowerCase() === skill)),
      )
      .sort((a, b) => b.accountId - a.accountId);
    return view.pageOf(found, query, view.talentSummary);
  }],
  ["GET", "/talent/{publicId}", "COMPANY", (context) => view.talentProfile(findTalent(context))],
  ["POST", "/talent/{publicId}/invitations", "COMPANY", invite],
  ["GET", "/companies/me/invitations", "COMPANY", (context) => {
    const { db } = context;
    return db.invitations
      .filter((row) => {
        const job = view.jobOf(db, row.jobId);
        return job.companyId === caller(context).id && !job.deletedAt;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
      .map((row) => view.sentInvitation(db, row));
  }],
];

/** Fixed paths come before {variables}: "/companies/me" must not match "/companies/{id}". */
export const ROUTES: Route[] = [...accountRoutes, ...seekerRoutes, ...companyRoutes, ...talentRoutes, ...publicRoutes];
