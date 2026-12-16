import { describe, expect, it } from "vitest";
import { api } from "@/lib/api/endpoints";
import { endOfMarketDay } from "@/lib/dates";
import { jobPostingData, jsonLdText, markdownToHtml, organizationData, plainText } from "@/lib/seo";

describe("markdownToHtml", () => {
  it("turns paragraphs, lists, headings and emphasis into simple HTML", () => {
    const markdown = "## What you do\n\nYou **build** our *API*.\nAnd test it.\n\n- Java\n- SQL\n  and more\n\n1. Apply\n2. Talk to us";
    expect(markdownToHtml(markdown)).toBe(
      "<h3>What you do</h3><p>You <strong>build</strong> our <em>API</em>.<br>And test it.</p>" +
        "<ul><li>Java</li><li>SQL and more</li></ul><ol><li>Apply</li><li>Talk to us</li></ol>",
    );
  });

  it("keeps whatever a company typed as text, never as HTML", () => {
    expect(markdownToHtml('<script>alert("hi")</script> & [a link](javascript:alert(1))')).toBe(
      "<p>&lt;script&gt;alert(&quot;hi&quot;)&lt;/script&gt; &amp; a link</p>",
    );
  });
});

describe("plainText", () => {
  it("drops the markup and cuts long text at a word", () => {
    expect(plainText("## Hi\n\n- **Fast** [team](https://x.example)")).toBe("Hi Fast team");
    const cut = plainText("word ".repeat(100), 30);
    expect(cut).toBe("word word word word word word…");
    expect(cut.length).toBeLessThanOrEqual(30);
  });
});

describe("jsonLdText", () => {
  it("can't close the script tag it is written into", () => {
    const text = jsonLdText({ title: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ title: "</script><script>alert(1)</script>" });
  });
});

describe("endOfMarketDay", () => {
  it("knows Brussels' summer and winter time", () => {
    expect(endOfMarketDay("2027-01-20")).toBe("2027-01-20T23:59:59+01:00");
    expect(endOfMarketDay("2027-07-20")).toBe("2027-07-20T23:59:59+02:00");
  });
});

describe("jobPostingData", () => {
  it("describes an open job the way Google for Jobs reads it", async () => {
    const summary = (await api.searchJobs({ workMode: "ON_SITE" })).content[0];
    const job = await api.job(summary.id);
    const data = jobPostingData(job)!;
    expect(data).toMatchObject({
      "@type": "JobPosting",
      title: job.title,
      datePosted: job.publishedAt,
      validThrough: endOfMarketDay(job.expirationDate),
      directApply: true,
      hiringOrganization: { "@type": "Organization", name: job.company.name },
      jobLocation: { address: { addressCountry: job.country } },
      baseSalary: { currency: "EUR", value: { minValue: job.salary.min, maxValue: job.salary.max, unitText: job.salary.period } },
    });
    expect(data).not.toHaveProperty("jobLocationType");
  });

  it("marks remote jobs and says from where people may apply", async () => {
    const summary = (await api.searchJobs({ workMode: "REMOTE" })).content[0];
    const data = jobPostingData(await api.job(summary.id))!;
    expect(data).toMatchObject({
      jobLocationType: "TELECOMMUTE",
      applicantLocationRequirements: { "@type": "Country", name: summary.country },
    });
  });

  it("leaves out jobs that aren't open", async () => {
    const job = await api.job((await api.searchJobs({})).content[0].id);
    expect(jobPostingData({ ...job, status: "CLOSED" })).toBeNull();
  });
});

describe("organizationData", () => {
  it("describes a company", async () => {
    const company = await api.company((await api.searchJobs({})).content[0].company.id);
    expect(organizationData(company)).toMatchObject({ "@type": "Organization", name: company.name });
  });
});
