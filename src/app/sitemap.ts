import type { MetadataRoute } from "next";
import { api } from "@/lib/api/endpoints";
import { IS_DEMO, SITE_URL } from "@/lib/config";

// Read from the backend whenever a search engine asks (rarely), not once when the site is built: the build
// can't reach the backend, and jobs change every day.
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
/** One sitemap may list 50,000 addresses. Past a few thousand jobs, split it with generateSitemaps. */
const MAX_PAGES = 100;

/** The public pages search engines should know about: the fixed ones, every open job, every hiring company. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/jobs`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/companies`, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${SITE_URL}/imprint`, changeFrequency: "yearly", priority: 0.1 },
  ];
  if (IS_DEMO) return fixed;

  const [jobs, companies] = await Promise.all([
    allPages((page, signal) => api.searchJobs({ page, size: PAGE_SIZE, sort: "NEWEST" }, signal)),
    allPages((page, signal) => api.hiringCompanies({ page, size: PAGE_SIZE }, signal)),
  ]);
  return [
    ...fixed,
    ...jobs.map((job) => ({
      url: `${SITE_URL}/jobs/${job.id}`,
      lastModified: job.publishedAt ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...companies.map((company) => ({
      url: `${SITE_URL}/companies/${company.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}

/** Every item of a paged list. If the backend stops answering, the pages read so far are still listed. */
async function allPages<T>(
  read: (page: number, signal: AbortSignal) => Promise<{ content: T[]; totalPages: number }>,
): Promise<T[]> {
  const items: T[] = [];
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const result = await read(page, AbortSignal.timeout(5000));
      items.push(...result.content);
      if (page + 1 >= result.totalPages) break;
    }
  } catch {
    // Better a shorter list than none: the next visit of the search engine fills it in.
  }
  return items;
}
