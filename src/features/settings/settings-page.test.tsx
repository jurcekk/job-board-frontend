import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RequireLogin } from "@/components/layout/require-login";
import { SettingsPage } from "@/features/settings/settings-page";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { loadDemo } from "@/lib/demo/store";
import { useSessionStore } from "@/stores/session";
import { at, navigation } from "@/test/navigation";
import { logInAs, renderWithApp } from "@/test/render";

describe("SettingsPage", () => {
  it("names the account and switches colors", async () => {
    await logInAs("seeker");
    const { user } = renderWithApp(<SettingsPage />);
    expect(await screen.findByText("anna@jobseeker.example")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    await user.click(screen.getByRole("radio", { name: "Light" }));
    await waitFor(() => expect(document.documentElement).not.toHaveClass("dark"));
  });

  it("changes the password, refusing a wrong current one", async () => {
    await logInAs("company");
    const { user } = renderWithApp(<SettingsPage />);
    expect(await screen.findByText("hr@northwind.example")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Current password"), "wrong-one");
    await user.type(screen.getByLabelText("New password"), "brand-new-1");
    await user.click(screen.getByRole("button", { name: "Change the password" }));
    expect(await screen.findByText("This isn't your current password.")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Current password"));
    await user.type(screen.getByLabelText("Current password"), "dev-password");
    await user.click(screen.getByRole("button", { name: "Change the password" }));
    expect(await screen.findByText("Your password is changed.")).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toHaveValue("");
    await logInAs("hr@northwind.example", "brand-new-1");
  });

  it("shows unexpected problems above the password form", async () => {
    await logInAs("seeker");
    vi.spyOn(api, "changePassword").mockRejectedValueOnce(new ApiError(500));
    const { user } = renderWithApp(<SettingsPage />);
    await user.type(screen.getByLabelText("Current password"), "dev-password");
    await user.type(screen.getByLabelText("New password"), "brand-new-1");
    await user.click(screen.getByRole("button", { name: "Change the password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/on our side/);
  });

  it("logs out", async () => {
    await logInAs("seeker");
    const { user } = renderWithApp(<SettingsPage />);
    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(useSessionStore.getState().session).toBeNull();
    expect(navigation.push).toHaveBeenCalledWith("/");
  });

  it("deletes the account only after the password and a second question", async () => {
    await logInAs("seeker");
    const { user } = renderWithApp(<SettingsPage />);
    expect(screen.getByText(/Your profile, CV, applications/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete your account for good?" });
    await user.click(within(dialog).getByRole("button", { name: "Yes, delete it" }));
    expect(await screen.findByText("This isn't your password.")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Your password"));
    await user.type(screen.getByLabelText("Your password"), "dev-password");
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "No, keep it" }));
    expect(loadDemo().accounts.some((account) => account.email === "anna@jobseeker.example")).toBe(true);

    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Yes, delete it" }));
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/"));
    expect(useSessionStore.getState().session).toBeNull();
    expect(loadDemo().accounts.some((account) => account.email === "anna@jobseeker.example")).toBe(false);
  });

  it("tells a company what deleting means for its jobs", async () => {
    await logInAs("company");
    renderWithApp(<SettingsPage />);
    expect(screen.getByText(/Your company page and all your jobs disappear/)).toBeInTheDocument();
  });
});

describe("RequireLogin", () => {
  it("sends guests to log in, and back here afterwards", () => {
    at("/settings");
    renderWithApp(<RequireLogin>secret</RequireLogin>);
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
    expect(navigation.replace).toHaveBeenCalledWith("/login?next=%2Fsettings");
  });

  it("waits while the login is being read", () => {
    useSessionStore.setState({ ready: false });
    renderWithApp(<RequireLogin>secret</RequireLogin>);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it("shows the page to the right account, and explains to the wrong one", async () => {
    await logInAs("seeker");
    const { rerender } = renderWithApp(<RequireLogin role="USER">for seekers</RequireLogin>);
    expect(screen.getByText("for seekers")).toBeInTheDocument();
    rerender(<RequireLogin role="COMPANY">for companies</RequireLogin>);
    expect(screen.getByRole("heading", { name: "This page is for companies" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to your home page" })).toHaveAttribute("href", "/me");
  });

  it("goes home after logging out on purpose, and to the login page when the hour runs out", async () => {
    await logInAs("seeker");
    at("/settings");
    const { unmount } = renderWithApp(<RequireLogin>secret</RequireLogin>);
    useSessionStore.getState().logOut();
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/"));
    unmount();

    await logInAs("seeker");
    renderWithApp(<RequireLogin>secret</RequireLogin>);
    useSessionStore.getState().expire();
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/login?next=%2Fsettings"));
  });
});
