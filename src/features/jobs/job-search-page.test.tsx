import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { JobSearchPage } from "@/features/jobs/job-search-page";
import { api } from "@/lib/api/endpoints";
import { ApiError, NO_ANSWER } from "@/lib/api/errors";
import { useRecentSearches } from "@/stores/recent-searches";
import { matchMediaFor } from "@/test/media";
import { at, navigation } from "@/test/navigation";
import { renderWithApp } from "@/test/render";

const empty = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

describe("JobSearchPage", () => {
  it("lists twenty jobs at a time, with their number and paging", async () => {
    at("/jobs");
    renderWithApp(<JobSearchPage />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading jobs");
    expect(await screen.findAllByRole("article")).toHaveLength(20);
    expect(screen.getByRole("heading", { name: /^\d+ jobs$/ })).toBeInTheDocument();
    const pages = screen.getByRole("navigation", { name: "Pages" });
    expect(pages).toHaveTextContent(/Page 1 of \d+/);
    expect(within(pages).getByRole("link", { name: "Next page" })).toHaveAttribute("href", "/jobs?page=2");
  });

  it("shows the filters from the address as chips that remove themselves", async () => {
    at("/jobs?q=developer&workMode=REMOTE&sort=SALARY");
    const { user } = renderWithApp(<JobSearchPage />);
    const chips = screen.getByRole("list", { name: "Filters that are on" });
    expect(within(chips).getAllByRole("button").map((b) => b.textContent)).toEqual([
      "“developer”: remove this filter", "Work from home: remove this filter", "Clear all",
    ]);
    await user.click(within(chips).getByRole("button", { name: /Work from home/ }));
    expect(navigation.replace).toHaveBeenLastCalledWith("/jobs?q=developer&sort=SALARY", { scroll: false });
    await user.click(within(chips).getByRole("button", { name: "Clear all" }));
    expect(navigation.replace).toHaveBeenLastCalledWith("/jobs?sort=SALARY", { scroll: false });
  });

  it("searches, remembers the search, and offers it again", async () => {
    at("/jobs");
    const { user, unmount } = renderWithApp(<JobSearchPage />);
    await user.type(screen.getByLabelText("What work?"), "nurse");
    await user.selectOptions(screen.getByLabelText("Where?"), "Spain");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(navigation.push).toHaveBeenCalledWith("/jobs?q=nurse&country=ES");
    expect(useRecentSearches.getState().searches).toEqual([{ q: "nurse", country: "ES" }]);
    unmount();

    const again = renderWithApp(<JobSearchPage />);
    expect(screen.getByRole("link", { name: "nurse in Spain" })).toHaveAttribute("href", "/jobs?q=nurse&country=ES");
    await again.user.click(screen.getByRole("button", { name: "Forget them" }));
    expect(screen.queryByText("Your recent searches:")).not.toBeInTheDocument();
  });

  it("applies sidebar filters and the order at once", async () => {
    at("/jobs");
    const { user } = renderWithApp(<JobSearchPage />);
    const sidebar = screen.getByRole("complementary", { name: "Filters" });
    await user.selectOptions(within(sidebar).getByLabelText("Where you work"), "Partly from home");
    expect(navigation.replace).toHaveBeenLastCalledWith("/jobs?workMode=HYBRID", { scroll: false });
    await user.selectOptions(screen.getByLabelText("Order"), "Highest pay first");
    expect(navigation.replace).toHaveBeenLastCalledWith("/jobs?sort=SALARY", { scroll: false });
  });

  it("applies typed filters once typing pauses", async () => {
    at("/jobs");
    const { user } = renderWithApp(<JobSearchPage />);
    const sidebar = screen.getByRole("complementary", { name: "Filters" });
    await user.type(within(sidebar).getByLabelText("City"), "Berlin");
    await user.type(within(sidebar).getByLabelText("Amount in euros"), "4000");
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/jobs?city=Berlin", { scroll: false }), { timeout: 2000 });
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith(expect.stringContaining("minSalary=4000&salaryPeriod=MONTH"), { scroll: false }), { timeout: 2000 });
  });

  it("on phones, collects filters in a panel and shows how many jobs they leave", async () => {
    at("/jobs?q=engineer");
    const { user } = renderWithApp(<JobSearchPage />);
    await user.click(screen.getByRole("button", { name: /^Filters/ }));
    const panel = await screen.findByRole("dialog", { name: "Filters" });
    await user.selectOptions(within(panel).getByLabelText("Experience"), "Leads a team");
    const show = await within(panel).findByRole("button", { name: /^Show \d+ jobs?$/ }, { timeout: 2000 });
    await user.click(show);
    expect(navigation.replace).toHaveBeenLastCalledWith("/jobs?q=engineer&experienceLevel=LEAD", { scroll: false });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("clears the panel's filters but keeps the words searched for", async () => {
    at("/jobs?q=engineer&workMode=REMOTE");
    const { user } = renderWithApp(<JobSearchPage />);
    expect(screen.getByRole("button", { name: /^Filters/ })).toHaveTextContent("2 on");
    await user.click(screen.getByRole("button", { name: /^Filters/ }));
    const panel = await screen.findByRole("dialog", { name: "Filters" });
    await user.click(within(panel).getByRole("button", { name: "Clear all" }));
    expect(within(panel).getByLabelText("Where you work")).toHaveValue("");
    await user.click(await within(panel).findByRole("button", { name: /^Show \d+ jobs?$/ }, { timeout: 2000 }));
    expect(navigation.replace).toHaveBeenLastCalledWith("/jobs?q=engineer", { scroll: false });
  });

  it("explains an empty result and offers to clear the filters", async () => {
    vi.spyOn(api, "searchJobs").mockResolvedValue(empty);
    at("/jobs?city=Atlantis");
    const { user } = renderWithApp(<JobSearchPage />);
    expect(await screen.findByRole("heading", { name: "No jobs match all of this" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear all filters" }));
    expect(navigation.replace).toHaveBeenLastCalledWith("/jobs", { scroll: false });
  });

  it("says when there are no jobs at all", async () => {
    vi.spyOn(api, "searchJobs").mockResolvedValue(empty);
    at("/jobs");
    renderWithApp(<JobSearchPage />);
    expect(await screen.findByText(/There are no open jobs right now/)).toBeInTheDocument();
  });

  it("explains a failure", async () => {
    vi.spyOn(api, "searchJobs").mockRejectedValue(new ApiError(NO_ANSWER));
    at("/jobs");
    renderWithApp(<JobSearchPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/can't reach Job Board/);
  });

  it("on wide screens, shows the chosen job beside the list", async () => {
    matchMediaFor("80rem");
    at("/jobs?q=Nurse");
    renderWithApp(<JobSearchPage />);
    const [first] = await screen.findAllByRole("article");
    const link = within(first).getAllByRole("link")[0];
    expect(link).toHaveAttribute("href", expect.stringMatching(/^\/jobs\?q=Nurse&job=\d+$/));
    expect(link).toHaveAttribute("aria-current", "true");
    const preview = screen.getByRole("complementary", { name: "Selected job" });
    expect(await within(preview).findByRole("heading", { level: 2, name: first.querySelector("h2")!.textContent! })).toBeInTheDocument();
    expect(within(preview).getByRole("link", { name: /Open the job's own page/ })).toHaveAttribute("href", expect.stringMatching(/^\/jobs\/\d+$/));
  });
});
