import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { CompanyPage } from "@/features/companies/company-page";
import { jobKeys } from "@/features/jobs/queries";
import { loadCompany, loadCompanyJobs } from "@/lib/api/server-data";
import { formatPlace, plural } from "@/lib/format";
import { organizationData, plainText } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/companies/[id]">): Promise<Metadata> {
  const id = Number((await params).id);
  const [company, jobs] = await Promise.all([loadCompany(id), loadCompanyJobs(id)]);
  if (company.status === "missing") return { title: "Company not found", robots: { index: false } };
  if (company.status === "unknown") return {};

  const { data } = company;
  const open = jobs.status === "found" ? jobs.data.length : null;
  const facts = [
    open === null ? null : open > 0 ? `${plural(open, "open job")} on Job Board` : null,
    formatPlace(data.city, data.country) || null,
  ].filter(Boolean);
  const description = plainText([facts.length ? `${facts.join(", ")}.` : "", data.description ?? ""].join("\n\n"));
  return {
    title: `Jobs at ${data.name}`,
    description,
    alternates: { canonical: `/companies/${data.id}` },
    openGraph: { type: "website", title: data.name, description, url: `/companies/${data.id}` },
  };
}

/** A company's page with its profile and open jobs in it, read on the server (see the job page). */
export default async function Page({ params }: PageProps<"/companies/[id]">) {
  const id = Number((await params).id);
  const [company, jobs] = await Promise.all([loadCompany(id), loadCompanyJobs(id)]);
  if (company.status !== "found") return <CompanyPage id={id} />;

  const queryClient = new QueryClient();
  queryClient.setQueryData(jobKeys.company(id), company.data);
  if (jobs.status === "found") queryClient.setQueryData(jobKeys.companyJobs(id), jobs.data);
  return (
    <>
      <JsonLd data={organizationData(company.data)} />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <CompanyPage id={id} />
      </HydrationBoundary>
    </>
  );
}
