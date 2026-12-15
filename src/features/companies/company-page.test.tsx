import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CompanyPage } from "@/features/companies/company-page";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { renderWithApp } from "@/test/render";

async function someCompany() {
  return (await api.searchJobs({ q: "Truck Driver" })).content[0].company;
}

describe("CompanyPage", () => {
  it("shows the company and its open jobs", async () => {
    const company = await someCompany();
    renderWithApp(<CompanyPage id={company.id} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading the company");
    expect(await screen.findByRole("heading", { level: 1, name: company.name })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: `About ${company.name}` })).toBeInTheDocument();
    const jobs = await screen.findByRole("list", { name: /open jobs? at/ });
    expect(within(jobs).getAllByRole("article").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: /^Open jobs \(\d+\)$/ })).toBeInTheDocument();
  });

  it("links to the website in a new tab", async () => {
    const company = await someCompany();
    vi.spyOn(api, "company").mockResolvedValue({ ...(await api.company(company.id)), websiteUrl: "https://example.com" });
    renderWithApp(<CompanyPage id={company.id} />);
    expect(await screen.findByRole("link", { name: /Visit their website/ })).toHaveAttribute("target", "_blank");
  });

  it("says when a company has no open jobs", async () => {
    const company = await someCompany();
    vi.spyOn(api, "companyJobs").mockResolvedValue([]);
    renderWithApp(<CompanyPage id={company.id} />);
    expect(await screen.findByText(`${company.name} has no open jobs right now.`)).toBeInTheDocument();
  });

  it("says a missing company isn't here, and explains other failures", async () => {
    renderWithApp(<CompanyPage id={99999} />);
    expect(await screen.findByRole("heading", { name: "This company isn't on Job Board" })).toBeInTheDocument();
    vi.spyOn(api, "company").mockRejectedValueOnce(new ApiError(500));
    renderWithApp(<CompanyPage id={1} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/on our side/);
  });

  it("explains when the jobs can't be loaded", async () => {
    const company = await someCompany();
    vi.spyOn(api, "companyJobs").mockRejectedValue(new ApiError(500));
    renderWithApp(<CompanyPage id={company.id} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/on our side/);
  });
});
