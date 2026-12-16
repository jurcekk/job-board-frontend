import type { CompanyPage, Job } from "@/lib/api/schemas";
import { absoluteUrl, SITE_URL } from "@/lib/config";
import { endOfMarketDay } from "@/lib/dates";

/** The site's name, as search results and shared links show it. */
export const SITE_NAME = "Job Board";

/** A job page's title, in the browser and in search results. */
export function jobTitle(job: Pick<Job, "title" | "company">): string {
  return `${job.title} at ${job.company.name}`;
}

const EMPLOYMENT_TYPE: Record<Job["employmentType"], string> = {
  FULL_TIME: "FULL_TIME",
  PART_TIME: "PART_TIME",
  CONTRACT: "CONTRACTOR",
  TEMPORARY: "TEMPORARY",
  INTERNSHIP: "INTERN",
};

/**
 * Structured data for a job, in the shape Google for Jobs reads (schema.org JobPosting): with it the job can
 * show up in Google's job search, with the salary and the place. Only for jobs that are open.
 */
export function jobPostingData(job: Job): Record<string, unknown> | null {
  if (job.status !== "PUBLISHED" || !job.publishedAt) return null;
  const remote = job.workMode === "REMOTE";
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: markdownToHtml(job.description),
    identifier: { "@type": "PropertyValue", name: SITE_NAME, value: String(job.id) },
    url: absoluteUrl(`/jobs/${job.id}`),
    datePosted: job.publishedAt,
    // People can apply until the end of the last day, Brussels time, like everywhere on the site.
    validThrough: endOfMarketDay(job.expirationDate),
    employmentType: EMPLOYMENT_TYPE[job.employmentType],
    directApply: true,
    hiringOrganization: {
      "@type": "Organization",
      name: job.company.name,
      ...(job.company.logoUrl ? { logo: absoluteUrl(job.company.logoUrl) } : {}),
    },
    // A remote job still says where the employer is, if it knows; and who may apply: people in that country.
    ...(job.city || !remote
      ? {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              ...(job.city ? { addressLocality: job.city } : {}),
              addressCountry: job.country,
            },
          },
        }
      : {}),
    ...(remote
      ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: job.country } }
      : {}),
    baseSalary: {
      "@type": "MonetaryAmount",
      currency: job.salary.currency,
      value: {
        "@type": "QuantitativeValue",
        minValue: job.salary.min,
        maxValue: job.salary.max,
        unitText: job.salary.period,
      },
    },
    ...(job.skills.length > 0 ? { skills: job.skills.join(", ") } : {}),
  };
}

/** Structured data for a company's page (schema.org Organization). */
export function organizationData(company: CompanyPage): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.name,
    url: absoluteUrl(`/companies/${company.id}`),
    ...(company.websiteUrl ? { sameAs: company.websiteUrl } : {}),
    ...(company.logoUrl ? { logo: absoluteUrl(company.logoUrl) } : {}),
    ...(company.description ? { description: plainText(company.description, 500) } : {}),
    ...(company.country
      ? {
          address: {
            "@type": "PostalAddress",
            ...(company.city ? { addressLocality: company.city } : {}),
            addressCountry: company.country,
          },
        }
      : {}),
  };
}

/** The site itself, for the home page: search engines may offer a job search box straight from their results. */
export function websiteData(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/jobs?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

/**
 * Structured data as the text of a script tag. "<" is escaped, so text that companies wrote (a job title
 * like "</script><script>…") can't end the tag early and become HTML.
 */
export function jsonLdText(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// An address may hold one level of brackets itself, as in https://en.wikipedia.org/wiki/Java_(language).
const ADDRESS = String.raw`\((?:[^()]|\([^()]*\))*\)`;
const IMAGE = new RegExp(String.raw`!\[[^\]]*\]` + ADDRESS, "g");
const LINK = new RegExp(String.raw`\[([^\]]*)\]` + ADDRESS, "g");

/**
 * Markdown as plain text, for a page description in search results: no markup, one line, cut at a word.
 */
export function plainText(markdown: string, maxLength = 160): string {
  const text = markdown
    .replace(IMAGE, "")
    .replace(LINK, "$1") // links: keep the words
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "") // headings, quotes, list markers
    .replace(/(\*\*|__|\*|_|`)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= maxLength) return text;
  const room = maxLength - 1; // one character for the "…"
  const end = text[room] === " " ? room : text.lastIndexOf(" ", room);
  return `${text.slice(0, end > room / 2 ? end : room).replace(/[\s,.;:]+$/, "")}…`;
}

/**
 * Markdown as simple HTML, which Google wants for a job's description: paragraphs, lists, headings, bold and
 * italic. Everything is escaped first, so whatever a company typed stays text.
 */
export function markdownToHtml(markdown: string): string {
  const blocks: string[] = [];
  let paragraph: string[] = [];
  // In an object, so TypeScript follows its changes inside the helper functions.
  const open: { list: { tag: "ul" | "ol"; items: string[] } | null } = { list: null };

  const flushParagraph = () => {
    if (paragraph.length) blocks.push(`<p>${paragraph.map(inline).join("<br>")}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    const { list } = open;
    if (list) blocks.push(`<${list.tag}>${list.items.map((item) => `<li>${inline(item)}</li>`).join("")}</${list.tag}>`);
    open.list = null;
  };

  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const heading = /^\s{0,3}#{1,6}\s+(.*)$/.exec(line);
    const bullet = /^\s{0,3}[-*+]\s+(.*)$/.exec(line);
    const numbered = /^\s{0,3}\d+[.)]\s+(.*)$/.exec(line);
    if (!line.trim()) {
      flushParagraph();
      flushList();
    } else if (heading) {
      flushParagraph();
      flushList();
      blocks.push(`<h3>${inline(heading[1].replace(/\s+#+\s*$/, ""))}</h3>`);
    } else if (bullet || numbered) {
      flushParagraph();
      const tag = bullet ? "ul" : "ol";
      if (open.list?.tag !== tag) flushList();
      open.list ??= { tag, items: [] };
      open.list.items.push((bullet ?? numbered)![1]);
    } else if (open.list) {
      // A line under a list item continues it.
      open.list.items[open.list.items.length - 1] += ` ${line.trim()}`;
    } else {
      paragraph.push(line.trim().replace(/^>\s?/, ""));
    }
  }
  flushParagraph();
  flushList();
  return blocks.join("");
}

function inline(text: string): string {
  return escapeHtml(text)
    .replace(IMAGE, "")
    .replace(LINK, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "<strong>$2</strong>")
    .replace(/(\*|_)(.+?)\1/g, "<em>$2</em>")
    .replace(/`([^`]+)`/g, "$1");
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
