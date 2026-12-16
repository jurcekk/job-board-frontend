import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BottomNav } from "@/components/layout/bottom-nav";
import { DemoBanner } from "@/components/layout/demo-banner";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SessionKeeper } from "@/components/layout/session-keeper";
import { ThemeMenu } from "@/components/layout/theme-menu";
import { loadDemo, saveCookies, saveDemo } from "@/lib/demo/store";
import { SESSION_KEY, useSessionStore } from "@/stores/session";
import { at, navigation } from "@/test/navigation";
import { logInAs, renderWithApp } from "@/test/render";

describe("Header", () => {
  it("offers guests the search, log in and sign up", () => {
    renderWithApp(<Header />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Find jobs" })).toHaveAttribute("href", "/jobs");
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/register");
    expect(screen.getByRole("link", { name: "Job Board" })).toHaveAttribute("href", "/");
  });

  it("marks where you are", () => {
    at("/jobs/5");
    renderWithApp(<Header />);
    expect(screen.getByRole("link", { name: "Find jobs" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "For companies" })).not.toHaveAttribute("aria-current");
  });

  it("hides the links until it knows who is looking, so they don't flicker", () => {
    useSessionStore.setState({ ready: false });
    renderWithApp(<Header />);
    expect(screen.getByRole("navigation", { name: "Main", hidden: true })).toHaveClass("invisible");
  });

  it("shows job seekers their own places and a menu with log out", async () => {
    await logInAs("seeker");
    const { user } = renderWithApp(<Header />);
    for (const name of ["Home", "Find jobs", "Saved jobs", "Applications", "Invitations"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Menu" }));
    expect(await screen.findByRole("menuitem", { name: "My profile" })).toHaveAttribute("href", "/me/profile");
    expect(screen.getByRole("menuitem", { name: "Settings" })).toHaveAttribute("href", "/settings");
    await user.click(screen.getByRole("menuitem", { name: "Log out" }));
    expect(useSessionStore.getState().session).toBeNull();
    expect(navigation.push).toHaveBeenCalledWith("/");
  });

  it("shows companies their hiring places", async () => {
    await logInAs("company");
    const { user } = renderWithApp(<Header />);
    for (const name of ["Our jobs", "Find people", "Invitations"]) expect(screen.getByRole("link", { name })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Menu" }));
    expect(await screen.findByRole("menuitem", { name: "Company profile" })).toHaveAttribute("href", "/hiring/profile");
  });
});

describe("BottomNav", () => {
  it("labels every place in words and marks the current one", () => {
    at("/jobs");
    renderWithApp(<BottomNav />);
    const links = within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Home", "Jobs", "Log in", "Sign up"]);
    expect(screen.getByRole("link", { name: "Jobs" })).toHaveAttribute("aria-current", "page");
  });

  it("shows nothing while loading, and short names for a company", async () => {
    useSessionStore.setState({ ready: false });
    const { rerender } = renderWithApp(<BottomNav />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    await act(async () => void (await logInAs("company")));
    act(() => useSessionStore.setState({ ready: true }));
    rerender(<BottomNav />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Home", "Jobs", "People", "Invites"]);
  });
});

describe("ThemeMenu", () => {
  it("switches to dark and back, and remembers the choice", async () => {
    const { user } = renderWithApp(<ThemeMenu />);
    await user.click(screen.getByRole("button", { name: "Colors" }));
    await user.click(await screen.findByRole("menuitemradio", { name: "Dark" }));
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(localStorage.getItem("theme")).toBe("dark");

    await user.click(screen.getByRole("button", { name: "Colors" }));
    expect(await screen.findByRole("menuitemradio", { name: "Dark" })).toBeChecked();
    await user.click(screen.getByRole("menuitemradio", { name: "Light" }));
    await waitFor(() => expect(document.documentElement).not.toHaveClass("dark"));
  });
});

describe("DemoBanner", () => {
  it("says it's a demo and starts over with fresh sample data, logged out", async () => {
    await logInAs("seeker");
    const db = loadDemo();
    db.jobs = [];
    saveDemo(db);
    const { user } = renderWithApp(<DemoBanner />);
    expect(screen.getByRole("complementary", { name: "Demo" })).toHaveTextContent("Sample jobs and people");

    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(await screen.findByText("The demo is back to how it started.")).toBeInTheDocument();
    expect(loadDemo().jobs.length).toBeGreaterThan(0);
    expect(useSessionStore.getState().session).toBeNull();
  });
});

describe("Footer", () => {
  it("links to the main places, including posting a job", () => {
    renderWithApp(<Footer />);
    expect(screen.getByRole("link", { name: "Post a job" })).toHaveAttribute("href", "/register?type=company");
  });

  it("offers settings instead of signing up to someone logged in", async () => {
    await logInAs("seeker");
    renderWithApp(<Footer />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Find jobs", "Companies", "Settings", "Privacy", "Terms", "Imprint"]);
  });
});

describe("SessionKeeper", () => {
  it("keeps a session whose login still works", async () => {
    const session = await logInAs("seeker");
    useSessionStore.setState({ ready: false });
    renderWithApp(<SessionKeeper />);
    await waitFor(() => expect(useSessionStore.getState().ready).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(useSessionStore.getState().session).toEqual(session);
  });

  it("ends a saved session whose login ended while the site was closed", async () => {
    await logInAs("seeker");
    saveCookies({ access: null, refresh: null }); // e.g. 30 days away: the browser dropped the cookies
    useSessionStore.setState({ ready: false });
    renderWithApp(<SessionKeeper />);
    await waitFor(() => expect(useSessionStore.getState()).toMatchObject({ session: null, expired: true }));
  });

  it("follows a login or logout in another tab", async () => {
    renderWithApp(<SessionKeeper />);
    const other = { state: { session: { accountId: 5, role: "USER", email: "a@b.eu" }, expired: false }, version: 2 };
    localStorage.setItem(SESSION_KEY, JSON.stringify(other));
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: SESSION_KEY })));
    await waitFor(() => expect(useSessionStore.getState().session?.accountId).toBe(5));
  });

  it("forgets the last person's data when someone else logs in", async () => {
    const { queryClient } = renderWithApp(<SessionKeeper />);
    queryClient.setQueryData(["me", "profile"], { firstName: "Anna" });
    queryClient.setQueryData(["categories"], []);
    await act(async () => void (await logInAs("company")));
    expect(queryClient.getQueryData(["me", "profile"])).toBeUndefined();
    expect(queryClient.getQueryData(["categories"])).toEqual([]);
  });
});
