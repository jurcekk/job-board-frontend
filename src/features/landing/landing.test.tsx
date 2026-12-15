import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { QuickSearch } from "@/features/jobs/quick-search";
import { CategoryGrid } from "@/features/landing/category-grid";
import { HowItWorks } from "@/features/landing/how-it-works";
import { NoticeBoard } from "@/features/landing/notice-board";
import { PrivacyDemo } from "@/features/landing/privacy-demo";
import { api } from "@/lib/api/endpoints";
import { ApiError, NO_ANSWER } from "@/lib/api/errors";
import { navigation } from "@/test/navigation";
import { renderWithApp } from "@/test/render";

const never = () => new Promise<never>(() => {});

describe("NoticeBoard", () => {
  it("pins the three newest jobs, with pay and place, and links to all of them", async () => {
    renderWithApp(<NoticeBoard />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading the newest jobs");
    const cards = await screen.findAllByRole("listitem");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent(/€[\d,]+ – €[\d,]+ (an hour|a month|a year)/);
    expect(within(cards[0]).getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^\/jobs\/\d+$/));
    expect(screen.getByRole("link", { name: /See all \d+ open jobs/ })).toHaveAttribute("href", "/jobs");
  });

  it("says so when there are no jobs", async () => {
    vi.spyOn(api, "searchJobs").mockResolvedValue({ content: [], page: 0, size: 3, totalElements: 0, totalPages: 0 });
    renderWithApp(<NoticeBoard />);
    expect(await screen.findByText(/No open jobs at the moment/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /See all/ })).not.toBeInTheDocument();
  });

  it("explains a lost connection and loads again on request", async () => {
    const search = vi.spyOn(api, "searchJobs").mockRejectedValueOnce(new ApiError(NO_ANSWER));
    const { user } = renderWithApp(<NoticeBoard />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/can't reach Job Board/);
    search.mockRestore();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findAllByRole("listitem")).toHaveLength(3);
  });
});

describe("CategoryGrid", () => {
  it("shows eight kinds of work first, and all sixteen on request", async () => {
    const { user } = renderWithApp(<CategoryGrid />);
    expect(await screen.findAllByRole("link")).toHaveLength(8);
    expect(screen.getByRole("link", { name: "Healthcare" })).toHaveAttribute("href", expect.stringMatching(/^\/jobs\?categoryId=\d+$/));
    await user.click(screen.getByRole("button", { name: "Show all 16 kinds of work" }));
    expect(screen.getAllByRole("link")).toHaveLength(16);
    expect(screen.queryByRole("button", { name: /Show all/ })).not.toBeInTheDocument();
  });

  it("shows placeholders while loading, and the problem when it fails", async () => {
    vi.spyOn(api, "categories").mockImplementationOnce(never);
    const { unmount } = renderWithApp(<CategoryGrid />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    unmount();

    vi.spyOn(api, "categories").mockRejectedValueOnce(new ApiError(500));
    renderWithApp(<CategoryGrid />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/on our side/);
  });
});

describe("QuickSearch", () => {
  it("goes to the search with what was asked", async () => {
    const { user } = renderWithApp(<QuickSearch />);
    await user.type(screen.getByLabelText("What work?"), "  nurse ");
    await user.selectOptions(screen.getByLabelText("Where?"), "Spain");
    await user.click(screen.getByRole("button", { name: "Find jobs" }));
    expect(navigation.push).toHaveBeenCalledWith("/jobs?q=nurse&country=ES");
  });

  it("searches everything when nothing is filled in, and offers shortcuts", async () => {
    const { user } = renderWithApp(<QuickSearch />);
    await user.click(screen.getByRole("button", { name: "Find jobs" }));
    expect(navigation.push).toHaveBeenCalledWith("/jobs");
    const shortcuts = within(screen.getByRole("list", { name: "Quick searches" })).getAllByRole("link");
    expect(shortcuts.map((link) => link.textContent)).toEqual(["Work from home", "Part-time", "Entry level"]);
  });
});

describe("HowItWorks", () => {
  it("names the three steps and shows an example application", () => {
    renderWithApp(<HowItWorks />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Add your CV once", "Write a few words, or don't", "See what happens next", "Your application as a warehouse worker",
    ]);
    expect(screen.getByRole("list", { name: "Example of an application's progress" })).toHaveTextContent("Sent (done)");
  });
});

describe("PrivacyDemo", () => {
  it("hides the name and contacts before applying and shows them after", async () => {
    const { user } = renderWithApp(<PrivacyDemo />);
    expect(screen.getByText("Name hidden")).toBeInTheDocument();
    expect(screen.queryByText("anna@jobseeker.example")).not.toBeInTheDocument();
    await user.click(screen.getByText("After you apply"));
    expect(await screen.findByText("Anna Novak")).toBeInTheDocument();
    expect(screen.getByText("anna@jobseeker.example")).toBeInTheDocument();
  });
});

describe("HomePage", () => {
  it("leads with what makes the site different and the search", async () => {
    renderWithApp(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Every job here tells you what it pays");
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Just pinned up", "Pick a kind of work", "Applying takes three short steps", "You decide who knows your name",
      "Looking for someone to hire?",
    ]);
    expect(screen.getByRole("link", { name: "Post a job" })).toBeInTheDocument();
    await screen.findAllByRole("link", { name: /Developer|Engineer|Nurse|Manager|Designer|Specialist|Agent|Lead/ });
  });
});
