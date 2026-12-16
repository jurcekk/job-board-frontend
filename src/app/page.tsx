import { JsonLd } from "@/components/shared/json-ld";
import { QuickSearch } from "@/features/jobs/quick-search";
import { CategoryGrid } from "@/features/landing/category-grid";
import { ForCompanies } from "@/features/landing/for-companies";
import { HowItWorks } from "@/features/landing/how-it-works";
import { NoticeBoard } from "@/features/landing/notice-board";
import { PrivacyDemo } from "@/features/landing/privacy-demo";
import { websiteData } from "@/lib/seo";

export default function HomePage() {
  return (
    <>
      <JsonLd data={websiteData()} />
      <section className="page-x grid grid-cols-1 items-center gap-10 pt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-16">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl xl:text-6xl">
            Every job here tells you what it pays
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground sm:text-xl">
            Search open jobs across the European Union, see the salary up front, and apply in three short steps.
          </p>
          <div className="mt-8">
            <QuickSearch />
          </div>
        </div>
        <NoticeBoard />
      </section>
      <CategoryGrid />
      <HowItWorks />
      <PrivacyDemo />
      <ForCompanies />
    </>
  );
}
