import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CompaniesPage } from "@/features/companies/companies-page";
import { navigation, at } from "@/test/navigation";
import { renderWithApp } from "@/test/render";

describe("CompaniesPage", () => {
  it("lists the companies that are hiring, the most open jobs first", async () => {
    at("/companies");
    renderWithApp(<CompaniesPage />);
    expect(await screen.findByRole("heading", { name: /^\d+ companies$/ })).toBeInTheDocument();
    const links = within(screen.getByRole("list")).getAllByRole("link");
    const counts = links.map((link) => Number(/(\d+) open jobs?/.exec(link.textContent ?? "")![1]));
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(links[0]).toHaveAttribute("href", expect.stringMatching(/^\/companies\/\d+$/));
  });

  it("finds a company by name", async () => {
    at("/companies?q=northwind");
    renderWithApp(<CompaniesPage />);
    expect(await screen.findByRole("heading", { name: "1 company" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Northwind Software/ })).toBeInTheDocument();
  });

  it("says so when no company matches, and searches from the form", async () => {
    at("/companies?q=nobody-by-this-name");
    const { user } = renderWithApp(<CompaniesPage />);
    expect(await screen.findByText("No hiring company has “nobody-by-this-name” in its name")).toBeInTheDocument();
    const name = screen.getByRole("searchbox", { name: "Company name" });
    await user.clear(name);
    await user.type(name, "Sol");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(navigation.push).toHaveBeenCalledWith("/companies?q=Sol");
  });
});
