import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { JobPage } from "@/features/jobs/job-page";
import { jobKeys } from "@/features/jobs/queries";
import { loadJob } from "@/lib/api/server-data";
import { formatPlace, formatSalary } from "@/lib/format";
import { jobPostingData, jobTitle, plainText } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/jobs/[id]">): Promise<Metadata> {
  const id = Number((await params).id);
  const job = await loadJob(id);
  // Gone or not public: the browser shows what it can, and search engines leave the address out.
  if (job.status === "missing") return { title: "This job isn't available", robots: { index: false } };
  if (job.status === "unknown") return {};

  const { data } = job;
  const title = jobTitle(data);
  // The salary and the place first: what people scan for in search results.
  const description = plainText(
    `${formatSalary(data.salary)}, ${formatPlace(data.city, data.country)}.\n\n${data.description}`,
  );
  return {
    title,
    description,
    alternates: { canonical: `/jobs/${data.id}` },
    openGraph: { type: "website", title, description, url: `/jobs/${data.id}` },
    robots: data.status === "PUBLISHED" ? undefined : { index: false },
  };
}

/**
 * A job's page arrives with the job in it (read on the server), so search engines see it, Google can list it
 * in its job search, and the browser has nothing to wait for. The page then works on in the browser as usual.
 */
export default async function Page({ params }: PageProps<"/jobs/[id]">) {
  const id = Number((await params).id);
  const job = await loadJob(id);
  if (job.status !== "found") return <JobPage id={id} />;

  const queryClient = new QueryClient();
  queryClient.setQueryData(jobKeys.job(id), job.data);
  const posting = jobPostingData(job.data);
  return (
    <>
      {posting && <JsonLd data={posting} />}
      <HydrationBoundary state={dehydrate(queryClient)}>
        <JobPage id={id} />
      </HydrationBoundary>
    </>
  );
}
