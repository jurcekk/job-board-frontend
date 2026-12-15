import type {
  CompanySize,
  EmploymentType,
  ExperienceLevel,
  ReferenceItem,
  Salary,
  WorkMode,
} from "@/lib/api/schemas";
import { addDays, marketDay } from "@/lib/dates";
import type { ApplicationRow, CompanyRow, DemoDb, FileRow, InvitationRow, JobRow, UserRow } from "@/lib/demo/types";

/** Raise this when the shape of the data changes: browsers then start over with fresh sample data. */
export const DEMO_VERSION = 1;
export const DEMO_PASSWORD = "dev-password";
/** The same sample logins as the backend's DevDataSeeder. */
export const DEMO_SEEKER = "anna@jobseeker.example";
export const DEMO_COMPANY = "hr@northwind.example";

/**
 * Enough to keep a typed password from lying around in localStorage as readable text. Not real security,
 * and it doesn't need to be: demo accounts exist only in this browser.
 */
export function demoHash(password: string): string {
  let hash = 0x811c9dc5;
  for (const char of `jobboard-demo:${password}`) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  }
  return hash.toString(16);
}

const CATEGORIES = [
  "Software Development", "Data & Analytics", "IT Operations & Support", "Design & UX", "Product Management",
  "Marketing & Communications", "Sales & Business Development", "Customer Service", "Finance & Accounting",
  "Human Resources", "Legal", "Engineering & Manufacturing", "Healthcare", "Education & Training",
  "Logistics & Supply Chain", "Hospitality & Tourism",
] as const;

const INDUSTRIES = [
  "Information Technology", "Financial Services", "Healthcare & Pharmaceuticals", "Manufacturing",
  "Retail & E-commerce", "Education", "Telecommunications", "Energy & Utilities", "Automotive",
  "Construction & Real Estate", "Transport & Logistics", "Media & Entertainment", "Hospitality & Tourism",
  "Consulting & Professional Services", "Public Sector & Non-profit",
] as const;

type Category = (typeof CATEGORIES)[number];

interface Template {
  title: string;
  category: Category;
  level: ExperienceLevel;
  /** Monthly gross pay in Germany; other countries are scaled by the company's payLevel. */
  pay: [number, number];
  skills: string[];
  role: string;
  onSiteOnly?: boolean;
}

interface CompanySeed {
  name: string;
  email: string;
  industry: (typeof INDUSTRIES)[number];
  size: CompanySize;
  city: string;
  country: string;
  payLevel: number;
  about: string;
  jobs: Template[];
}

const t = (
  title: string,
  category: Category,
  level: ExperienceLevel,
  pay: [number, number],
  skills: string[],
  role: string,
  onSiteOnly = false,
): Template => ({ title, category, level, pay, skills, role, onSiteOnly });

const COMPANIES: CompanySeed[] = [
  {
    name: "Northwind Software", email: DEMO_COMPANY, industry: "Information Technology", size: "S_51_200",
    city: "Berlin", country: "DE", payLevel: 1, about: "We build booking software for hotels.",
    jobs: [
      t("Java Backend Developer", "Software Development", "MID", [4000, 5500], ["Java", "Spring Boot", "SQL", "Docker"], "You'll work on the service that takes a booking from the first click to the confirmed room."),
      t("Customer Support Agent", "Customer Service", "ENTRY", [2300, 2900], ["Communication", "Zendesk"], "You'll answer questions from hotel receptions by phone and email, and pass on what they need to our developers."),
      t("UX/UI Designer", "Design & UX", "MID", [3500, 4800], ["Figma", "User Research"], "You'll visit hotels, watch how receptionists work, and make our screens simpler."),
      t("Accountant", "Finance & Accounting", "MID", [3200, 4300], ["Excel", "SAP", "IFRS"], "You'll look after our monthly accounts and help prepare the yearly report."),
      t("Engineering Team Lead", "Software Development", "LEAD", [7500, 9500], ["Java", "Leadership", "Architecture"], "You'll lead a team of six and still find time to write code."),
    ],
  },
  {
    name: "Canal Data", email: "jobs@canaldata.example", industry: "Information Technology", size: "S_11_50",
    city: "Amsterdam", country: "NL", payLevel: 1, about: "Analytics for e-commerce shops.",
    jobs: [
      t("Data Analyst", "Data & Analytics", "MID", [3500, 4800], ["SQL", "Python", "Power BI"], "You'll show online shops which products sell, which don't, and why."),
      t("Frontend Developer", "Software Development", "MID", [3800, 5200], ["TypeScript", "React", "CSS"], "You'll build the dashboards our customers open first thing in the morning."),
      t("Marketing Specialist", "Marketing & Communications", "JUNIOR", [2800, 3500], ["SEO", "Content Marketing"], "You'll write our newsletter and look after our website."),
    ],
  },
  {
    name: "Lumière Finance", email: "careers@lumiere.example", industry: "Financial Services", size: "S_501_1000",
    city: "Paris", country: "FR", payLevel: 0.95, about: "A digital bank for small businesses.",
    jobs: [
      t("Legal Counsel", "Legal", "SENIOR", [5200, 6800], ["Contract Law", "Banking Law"], "You'll review contracts and help new services follow banking rules."),
      t("Account Executive", "Sales & Business Development", "MID", [3500, 5000], ["B2B Sales", "Negotiation", "CRM"], "You'll help bakeries, workshops and studios open their first business account."),
      t("HR Generalist", "Human Resources", "MID", [3000, 4000], ["Recruiting", "Labour Law"], "You'll welcome new colleagues and answer questions about contracts, leave and pay."),
    ],
  },
  {
    name: "Alpska Logistika", email: "zaposlitev@alpska.example", industry: "Transport & Logistics", size: "S_201_500",
    city: "Ljubljana", country: "SI", payLevel: 0.65, about: "Road and rail freight across the Alps.",
    jobs: [
      t("Truck Driver", "Logistics & Supply Chain", "JUNIOR", [3200, 3900], ["Driving Licence C+E", "Route Planning"], "You'll drive regular routes to Austria and Italy, and be home every weekend.", true),
      t("Logistics Coordinator", "Logistics & Supply Chain", "JUNIOR", [2600, 3300], ["Excel", "Planning", "SAP"], "You'll plan which truck goes where, and keep customers informed."),
      t("Warehouse Worker", "Logistics & Supply Chain", "ENTRY", [2400, 2900], ["Forklift Licence", "Teamwork"], "You'll receive, store and load goods. We'll train you on the forklift if you don't have a licence yet.", true),
    ],
  },
  {
    name: "Sol Health", email: "talento@solhealth.example", industry: "Healthcare & Pharmaceuticals",
    size: "S_1000_PLUS", city: "Madrid", country: "ES", payLevel: 0.75, about: "Clinics and telemedicine.",
    jobs: [
      t("Registered Nurse", "Healthcare", "MID", [3300, 4200], ["Patient Care", "First Aid"], "You'll care for patients in our day clinic. There are no night shifts.", true),
      t("Physiotherapist", "Healthcare", "JUNIOR", [2900, 3600], ["Rehabilitation", "Patient Care"], "You'll help people get moving again after an operation or an injury.", true),
      t("Medical Receptionist", "Customer Service", "ENTRY", [2200, 2700], ["Communication", "Scheduling"], "You'll be the first person our patients meet, at the desk and on the phone.", true),
      t("Data Engineer", "Data & Analytics", "SENIOR", [5500, 7200], ["Python", "SQL", "Airflow"], "You'll keep the data behind our video consultations safe and correct."),
    ],
  },
  {
    name: "Wisła Games", email: "praca@wislagames.example", industry: "Media & Entertainment", size: "S_51_200",
    city: "Warsaw", country: "PL", payLevel: 0.6, about: "Indie studio making strategy games.",
    jobs: [
      t("Game Artist", "Design & UX", "JUNIOR", [2900, 3800], ["Illustration", "Blender"], "You'll draw the towns, ships and weather of our next game."),
      t("Community Manager", "Marketing & Communications", "JUNIOR", [2700, 3300], ["Social Media", "Communication"], "You'll talk with our players every day and bring their ideas to the team."),
    ],
  },
  {
    name: "Liffey Cloud", email: "jobs@liffeycloud.example", industry: "Telecommunications", size: "S_201_500",
    city: "Dublin", country: "IE", payLevel: 1.05, about: "Cloud hosting for European companies.",
    jobs: [
      t("DevOps Engineer", "IT Operations & Support", "SENIOR", [5500, 7500], ["Docker", "Kubernetes", "Linux"], "You'll keep several thousand servers running, and get a good night's sleep most nights."),
      t("IT Support Specialist", "IT Operations & Support", "ENTRY", [2400, 3000], ["Windows", "Networking"], "You'll help colleagues with laptops, phones and printers."),
      t("Product Manager", "Product Management", "SENIOR", [5500, 7500], ["Roadmapping", "Agile"], "You'll decide, with our customers, what we build next."),
    ],
  },
  {
    name: "Donau Motors", email: "karriere@donaumotors.example", industry: "Automotive", size: "S_1000_PLUS",
    city: "Vienna", country: "AT", payLevel: 0.95, about: "Electric drivetrains for buses.",
    jobs: [
      t("Assembly Technician", "Engineering & Manufacturing", "JUNIOR", [2900, 3500], ["Mechanics", "Quality Control"], "You'll assemble electric motors in a bright, quiet hall, in two shifts.", true),
      t("Electrical Engineer", "Engineering & Manufacturing", "SENIOR", [5200, 6900], ["Power Electronics", "CAD"], "You'll design the part that turns a battery into a moving bus."),
      t("Apprentice Trainer", "Education & Training", "SENIOR", [3900, 4800], ["Teaching", "Mechanics"], "You'll pass on your trade to twelve apprentices a year.", true),
    ],
  },
  {
    name: "Brera Design Studio", email: "lavoro@brera.example", industry: "Consulting & Professional Services",
    size: "S_11_50", city: "Milan", country: "IT", payLevel: 0.8, about: "Product design for startups.",
    jobs: [
      t("Industrial Designer", "Design & UX", "MID", [3400, 4500], ["CAD", "Prototyping"], "You'll turn sketches into lamps, kettles and bicycles people can hold."),
      t("Office Manager", "Human Resources", "MID", [2700, 3400], ["Organisation", "Excel"], "You'll keep the studio running, from deliveries to the summer party.", true),
    ],
  },
  {
    name: "Tejo Energy", email: "carreiras@tejo.example", industry: "Energy & Utilities", size: "S_501_1000",
    city: "Lisbon", country: "PT", payLevel: 0.65, about: "Solar and wind farms.",
    jobs: [
      t("Wind Turbine Technician", "Engineering & Manufacturing", "MID", [3400, 4300], ["Electrical Work", "Working at Height"], "You'll look after twenty turbines on the coast. Bring a head for heights.", true),
      t("Visitor Centre Host", "Hospitality & Tourism", "ENTRY", [2100, 2600], ["Communication", "English"], "You'll show school classes and tourists how wind becomes electricity.", true),
    ],
  },
];

/** A small random generator with a fixed start, so everyone sees the same sample jobs. */
function randomFrom(seed: number) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  return {
    int: (max: number) => Math.floor(next() * max),
    pick: <T>(...options: T[]): T => options[Math.floor(next() * options.length)],
  };
}

const items = (names: readonly string[]): ReferenceItem[] => names.map((name, index) => ({ id: index + 1, name }));

function payFor(template: Template, level: number, type: EmploymentType, yearly: boolean): Salary {
  const share = type === "PART_TIME" ? 0.5 : 1;
  const [min, max] = template.pay.map((amount) => amount * level * share);
  const round = (amount: number, to: number) => Math.round(amount / to) * to;
  if (type === "CONTRACT") {
    return { min: round((min / 160) * 1.3, 1), max: round((max / 160) * 1.3, 1), currency: "EUR", period: "HOUR" };
  }
  if (yearly) return { min: round(min * 12, 1000), max: round(max * 12, 1000), currency: "EUR", period: "YEAR" };
  return { min: round(min, 100), max: round(max, 100), currency: "EUR", period: "MONTH" };
}

function describe(company: CompanySeed, template: Template): string {
  return [
    `## About ${company.name}`, company.about, "",
    "## The role", template.role, "",
    "## What you bring", ...template.skills.map((skill) => `- ${skill}`), "",
    "## What we offer", "- Flexible working hours", "- 25 days of paid holiday", "- A yearly learning budget", "",
  ].join("\n");
}

interface SeekerSeed {
  email: string;
  name: [string, string];
  headline: string;
  bio: string;
  city: string;
  country: string;
  open: boolean;
  skills: string[];
  past: [title: string, company: string, start: string, end: string | null][];
  school: [school: string, degree: string, field: string, start: string, end: string];
  cv: boolean;
}

const SEEKERS: SeekerSeed[] = [
  {
    email: DEMO_SEEKER, name: ["Anna", "Novak"], headline: "Backend developer", city: "Ljubljana", country: "SI",
    bio: "I like quiet, reliable software and colleagues who explain things. Looking for my next challenge.",
    open: true, cv: true, skills: ["Java", "Spring Boot", "SQL"],
    past: [["Backend Developer", "Studio Breg", "2022-03-01", null], ["Junior Developer", "Savina Soft", "2019-09-01", "2022-02-28"]],
    school: ["University of Ljubljana", "Bachelor's degree", "Computer Science", "2016-10-01", "2019-07-15"],
  },
  {
    email: "marko@jobseeker.example", name: ["Marko", "Horvat"], headline: "Data analyst", city: "Zagreb",
    country: "HR", bio: "Looking for my next challenge.", open: false, cv: false, skills: ["Python", "SQL"],
    past: [["Data Analyst", "Jadran Insights", "2021-05-01", null]],
    school: ["University of Zagreb", "Master's degree", "Statistics", "2015-10-01", "2020-09-30"],
  },
  {
    email: "ines@jobseeker.example", name: ["Inês", "Carvalho"], headline: "Nurse with 20 years on the ward",
    city: "Porto", country: "PT", bio: "I'd like to move to day shifts and to train younger nurses.", open: true,
    cv: true, skills: ["Patient Care", "First Aid", "Teaching"],
    past: [["Registered Nurse", "Hospital do Douro", "2005-02-01", null]],
    school: ["Escola de Enfermagem do Porto", "Degree in Nursing", "Nursing", "2000-09-15", "2004-07-10"],
  },
  {
    email: "jonas@jobseeker.example", name: ["Jonas", "Weber"], headline: "Java developer, part-time",
    city: "Leipzig", country: "DE", bio: "Father of two, looking for 20 to 25 hours a week.", open: true, cv: true,
    skills: ["Java", "Kotlin", "SQL", "Docker"],
    past: [["Software Engineer", "Elster Systems", "2014-04-01", "2025-12-31"]],
    school: ["HTWK Leipzig", "Diploma", "Computer Science", "2008-10-01", "2013-09-30"],
  },
  {
    email: "margit@jobseeker.example", name: ["Margit", "Kovács"], headline: "Bookkeeper returning to work",
    city: "Győr", country: "HU", bio: "After a break for my family I'm ready to start again. Excel never left me.",
    open: true, cv: true, skills: ["Excel", "SAP", "Communication"],
    past: [["Bookkeeper", "Rába Textil", "1998-01-01", "2018-06-30"]],
    school: ["Széchenyi School of Commerce", "Certificate", "Accounting", "1994-09-01", "1997-06-15"],
  },
  {
    email: "pieter@jobseeker.example", name: ["Pieter", "de Vries"], headline: "Designer who talks to users",
    city: "Utrecht", country: "NL", bio: "I test with real people every week, also with people who don't like computers.",
    open: true, cv: true, skills: ["Figma", "User Research", "Prototyping"],
    past: [["UX Designer", "Polder Digital", "2020-01-01", null]],
    school: ["HKU Utrecht", "Bachelor's degree", "Interaction Design", "2015-09-01", "2019-07-01"],
  },
  {
    email: "sofia@jobseeker.example", name: ["Sofia", "Papadaki"], headline: "First job after university",
    city: "Thessaloniki", country: "GR", bio: "I finished in June and learn quickly.", open: true, cv: true,
    skills: ["Java", "Python", "English"], past: [],
    school: ["Aristotle University", "Bachelor's degree", "Informatics", "2022-09-15", "2026-06-30"],
  },
  {
    email: "luca@jobseeker.example", name: ["Luca", "Moretti"], headline: "Truck driver, C+E", city: "Trieste",
    country: "IT", bio: "Fifteen years without an accident. I speak Italian, Slovenian and some German.", open: true,
    cv: true, skills: ["Driving Licence C+E", "Route Planning"],
    past: [["Truck Driver", "Adria Trasporti", "2011-03-01", null]],
    school: ["Istituto Volta", "Vocational certificate", "Mechanics", "2004-09-10", "2008-06-20"],
  },
];

/** A fixed, valid UUID per person: 00000000-0000-4000-8000-000000000012. */
const publicIdFor = (accountId: number) => `00000000-0000-4000-8000-${String(accountId).padStart(12, "0")}`;

export function createSeed(now: Date = new Date()): DemoDb {
  const random = randomFrom(42);
  const day = marketDay(now);
  const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

  let nextId = 1;
  const newId = () => nextId++;
  const passwordHash = demoHash(DEMO_PASSWORD);
  const accounts: DemoDb["accounts"] = [];
  const addAccount = (email: string, role: "USER" | "COMPANY") => {
    const id = newId();
    accounts.push({ id, email, passwordHash, role, emailVerified: true, deletedAt: null });
    return id;
  };

  const companies: CompanyRow[] = COMPANIES.map((seed) => ({
    accountId: addAccount(seed.email, "COMPANY"),
    name: seed.name,
    description: `${seed.about} Based in ${seed.city}.`,
    websiteUrl: `https://${seed.email.split("@")[1]}`,
    industryId: INDUSTRIES.indexOf(seed.industry) + 1,
    companySize: seed.size,
    city: seed.city,
    country: seed.country,
    logoFileId: null,
    deletedAt: null,
  }));

  const files: FileRow[] = [];
  const users: UserRow[] = SEEKERS.map((seed) => {
    const accountId = addAccount(seed.email, "USER");
    const cvFileId = seed.cv ? newId() : null;
    if (cvFileId) {
      files.push({
        id: cvFileId, ownerId: accountId, filename: `CV ${seed.name.join(" ")}.pdf`, contentType: "application/pdf",
        sizeBytes: 180_000 + random.int(400_000), uploadedAt: ago(24 * 40), dataUrl: null,
      });
    }
    const [school, degree, fieldOfStudy, schoolStart, schoolEnd] = seed.school;
    return {
      accountId, publicId: publicIdFor(accountId), firstName: seed.name[0], lastName: seed.name[1],
      headline: seed.headline, bio: seed.bio, phone: null, city: seed.city, country: seed.country,
      profilePublic: seed.open, skills: [...seed.skills].sort(), cvFileId,
      experiences: seed.past.map(([jobTitle, companyName, startDate, endDate]) => ({
        id: newId(), jobTitle, companyName, startDate, endDate, description: null,
      })),
      educations: [{ id: newId(), school, degree, fieldOfStudy, startDate: schoolStart, endDate: schoolEnd }],
    };
  });

  // Each template appears twice with a different mix of contract, place and pay: 60 jobs.
  const jobs: JobRow[] = [];
  for (const round of [0, 1]) {
    COMPANIES.forEach((company, companyIndex) => {
      company.jobs.forEach((template) => {
        const workMode: WorkMode = template.onSiteOnly ? "ON_SITE" : random.pick("HYBRID", "HYBRID", "ON_SITE", "REMOTE");
        const employmentType: EmploymentType =
          round === 0
            ? "FULL_TIME"
            : template.level === "ENTRY"
              ? random.pick("PART_TIME", "TEMPORARY", "INTERNSHIP")
              : random.pick("PART_TIME", "CONTRACT", "FULL_TIME");
        const hoursOld = 2 + random.int(24 * 28);
        jobs.push({
          id: newId(), companyId: companies[companyIndex].accountId, title: template.title,
          description: describe(company, template), workMode, employmentType, experienceLevel: template.level,
          categoryId: CATEGORIES.indexOf(template.category) + 1, skills: [...template.skills].sort(),
          salary: payFor(template, company.payLevel, employmentType, random.int(5) === 0),
          city: workMode === "REMOTE" ? null : company.city, country: company.country, status: "PUBLISHED",
          expirationDate: addDays(day, 3 + random.int(55)), publishedAt: ago(hoursOld), deletedAt: null,
          createdAt: ago(hoursOld + 1), updatedAt: ago(hoursOld),
        });
      });
    });
  }

  const jobOf = (title: string, nth = 0) => jobs.filter((job) => job.title === title)[nth];
  const person = (firstName: string) => users.find((user) => user.firstName === firstName)!;

  // Northwind's list shows every state a job can be in.
  Object.assign(jobOf("Accountant", 1), { status: "DRAFT", publishedAt: null });
  Object.assign(jobOf("UX/UI Designer", 1), { status: "CLOSED" });
  Object.assign(jobOf("Customer Support Agent", 1), { expirationDate: addDays(day, -4) });
  // A removed job, so "Job removed" shows up in Anna's applications.
  Object.assign(jobOf("Frontend Developer", 1), { deletedAt: ago(30) });

  const applications: ApplicationRow[] = [];
  const addApplication = (
    firstName: string, job: JobRow, status: ApplicationRow["status"], hours: number, coverLetter: string | null = null,
  ) => {
    const user = person(firstName);
    const seen = status === "APPLIED" ? null : ago(Math.max(hours - 20, 1));
    applications.push({
      id: newId(), jobId: job.id, userId: user.accountId, cvFileId: user.cvFileId!, coverLetter, status,
      appliedAt: ago(hours), reviewedAt: seen, updatedAt: seen ?? ago(hours),
    });
  };
  const backend = jobOf("Java Backend Developer");
  addApplication("Anna", jobOf("Data Engineer"), "REVIEWED", 24 * 6, "I've worked with SQL every day for six years.");
  addApplication("Anna", jobOf("DevOps Engineer"), "ACCEPTED", 24 * 15);
  addApplication("Anna", jobOf("Product Manager"), "REJECTED", 24 * 20);
  addApplication("Anna", jobOf("Frontend Developer", 1), "REVIEWED", 24 * 12);
  addApplication("Jonas", backend, "APPLIED", 5, "Good morning!\n\nI'm looking for 20 to 25 hours a week. Your posting says full-time: would part-time be possible? I know Spring Boot well and can start in January.");
  addApplication("Sofia", backend, "APPLIED", 26, "This would be my first job. I learn quickly and I'd love to show you my final project.");
  addApplication("Margit", jobOf("Accountant"), "REVIEWED", 24 * 3, "I kept the books of a company with 300 employees for twenty years.");
  addApplication("Pieter", jobOf("UX/UI Designer"), "ACCEPTED", 24 * 9);
  addApplication("Margit", jobOf("Customer Support Agent"), "REJECTED", 24 * 8);

  const invitations: InvitationRow[] = [];
  const addInvitation = (
    firstName: string, job: JobRow, status: InvitationRow["status"], hours: number, message: string | null,
  ) =>
    invitations.push({
      id: newId(), jobId: job.id, userId: person(firstName).accountId, message, status, createdAt: ago(hours),
      respondedAt: status === "PENDING" ? null : ago(hours / 2),
    });
  addInvitation("Anna", backend, "PENDING", 24 * 2, "Your experience with Spring Boot fits our team well. We'd love to hear from you!");
  addInvitation("Anna", jobOf("Data Analyst"), "DECLINED", 24 * 18, null);
  addInvitation("Pieter", jobOf("UX/UI Designer"), "APPLIED", 24 * 11, "We visit hotels every month. Want to join us?");
  addInvitation("Sofia", jobOf("Engineering Team Lead"), "DECLINED", 24 * 7, null);

  const anna = person("Anna").accountId;
  const savedJobs = [backend, jobOf("Java Backend Developer", 1), jobOf("Customer Support Agent", 1)].map(
    (job, index) => ({ userId: anna, jobId: job.id, savedAt: ago(10 + index * 30) }),
  );

  const skillNames = [...new Set([...jobs.flatMap((job) => job.skills), ...users.flatMap((user) => user.skills)])].sort();

  return {
    version: DEMO_VERSION, seededOn: day, nextId, accounts, users, companies, jobs, applications, savedJobs,
    invitations, files, emails: [], categories: items(CATEGORIES), industries: items(INDUSTRIES),
    skills: items(skillNames),
  };
}
