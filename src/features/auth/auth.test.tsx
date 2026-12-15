import { act, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckEmail } from "@/features/auth/check-email";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";
import { LoginForm } from "@/features/auth/login-form";
import { RegisterForm } from "@/features/auth/register-form";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";
import { VerifyEmail } from "@/features/auth/verify-email";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { demoInbox } from "@/lib/demo/server";
import { useSessionStore } from "@/stores/session";
import { at, navigation } from "@/test/navigation";
import { logInAs, renderWithApp } from "@/test/render";

async function fillLogin(user: ReturnType<typeof renderWithApp>["user"], email: string, password: string) {
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Log in" }));
}

describe("LoginForm", () => {
  it("checks the fields before sending", async () => {
    at("/login");
    const { user } = renderWithApp(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Enter your email address.");
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("Enter your password.");
    expect(screen.getByLabelText("Email")).toHaveFocus();
  });

  it("logs in and goes to the account's home, or back where it came from", async () => {
    at("/login");
    const { user, unmount } = renderWithApp(<LoginForm />);
    await fillLogin(user, "anna@jobseeker.example", "dev-password");
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/me"));
    expect(useSessionStore.getState().session?.role).toBe("USER");
    unmount();

    useSessionStore.getState().logOut();
    at("/login?next=%2Fjobs%2F3%2Fapply");
    const again = renderWithApp(<LoginForm />);
    expect(screen.getByText("Please log in to continue.")).toBeInTheDocument();
    await fillLogin(again.user, "hr@northwind.example", "dev-password");
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/jobs/3/apply"));
  });

  it("ignores a 'next' address that leads off the site", async () => {
    at("/login?next=%2F%2Fevil.example");
    const { user } = renderWithApp(<LoginForm />);
    await fillLogin(user, "hr@northwind.example", "dev-password");
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/hiring"));
  });

  it("says when the email or password is wrong", async () => {
    const { user } = renderWithApp(<LoginForm />);
    await fillLogin(user, "anna@jobseeker.example", "wrong");
    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong email or password.");
    expect(useSessionStore.getState().session).toBeNull();
  });

  it("asks to confirm the email first, and sends a new link", async () => {
    await api.registerUser({ email: "new@example.com", password: "secret-123", firstName: "N", lastName: "E" });
    const { user } = renderWithApp(<LoginForm />);
    await fillLogin(user, "new@example.com", "secret-123");
    expect(await screen.findByText("Please confirm your email first")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Send me a new link" }));
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith("/check-email?email=new%40example.com"));
  });

  it("explains why someone was logged out", () => {
    useSessionStore.setState({ expired: true });
    renderWithApp(<LoginForm />);
    expect(screen.getByText("You were logged out")).toBeInTheDocument();
  });

  it("offers the demo accounts in demo mode", async () => {
    const { user } = renderWithApp(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "As a company" }));
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/hiring"));
  });

  it("sends someone who is already logged in onwards", async () => {
    await logInAs("seeker");
    renderWithApp(<LoginForm />);
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/me"));
    expect(screen.getByRole("button", { name: "Logging in…" })).toBeDisabled();
  });
});

describe("RegisterForm", () => {
  it("signs up a job seeker and asks them to check their email", async () => {
    at("/register");
    const { user } = renderWithApp(<RegisterForm />);
    expect(screen.getByRole("radio", { name: /I'm looking for work/ })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Create my account" }));
    expect(screen.getByLabelText("First name")).toHaveAccessibleDescription("Enter your first name.");

    await user.type(screen.getByLabelText("First name"), "Eva");
    await user.type(screen.getByLabelText("Last name"), "Kranjc");
    await user.type(screen.getByLabelText("Email"), "eva@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create my account" }));
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(/Use at least 8 characters/);

    await user.type(screen.getByLabelText("Password"), "-and-long");
    await user.click(screen.getByRole("button", { name: "Create my account" }));
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith("/check-email?email=eva%40example.com"));
    expect(demoInbox("eva@example.com", "EMAIL_VERIFICATION")).not.toBeNull();
  });

  it("signs up a company, chosen from the address or by tapping", async () => {
    at("/register?type=company");
    const { user } = renderWithApp(<RegisterForm />);
    expect(screen.getByRole("radio", { name: /I'm hiring/ })).toBeChecked();
    await user.type(screen.getByLabelText("Company name"), "Bakery Graz");
    await user.type(screen.getByLabelText("Email"), "bake@graz.at");
    await user.type(screen.getByLabelText("Password"), "secret-123");
    await user.click(screen.getByRole("button", { name: "Create the company account" }));
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith("/check-email?email=bake%40graz.at"));

    await user.click(screen.getByRole("radio", { name: /I'm looking for work/ }));
    expect(screen.getByLabelText("First name")).toBeInTheDocument();
  });

  it("points to logging in when the email already has an account", async () => {
    at("/register");
    const { user } = renderWithApp(<RegisterForm />);
    await user.type(screen.getByLabelText("First name"), "Anna");
    await user.type(screen.getByLabelText("Last name"), "Novak");
    await user.type(screen.getByLabelText("Email"), "anna@jobseeker.example");
    await user.type(screen.getByLabelText("Password"), "secret-123");
    await user.click(screen.getByRole("button", { name: "Create my account" }));
    expect(await screen.findByText("There's already an account with this email.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in instead" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "reset your password" })).toHaveAttribute("href", "/forgot-password");
  });

  it("shows other problems above the form", async () => {
    vi.spyOn(api, "registerCompany").mockRejectedValueOnce(new ApiError(500));
    at("/register?type=company");
    const { user } = renderWithApp(<RegisterForm />);
    await user.type(screen.getByLabelText("Company name"), "X");
    await user.type(screen.getByLabelText("Email"), "x@x.eu");
    await user.type(screen.getByLabelText("Password"), "secret-123");
    await user.click(screen.getByRole("button", { name: "Create the company account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/on our side/);
  });
});

describe("CheckEmail", () => {
  it("names the address, shows the demo link, and waits a minute between new links", async () => {
    await api.registerUser({ email: "eva@example.com", password: "secret-123", firstName: "E", lastName: "K" });
    at("/check-email?email=eva%40example.com");
    const { user } = renderWithApp(<CheckEmail />);
    expect(screen.getByText("eva@example.com")).toBeInTheDocument();
    const link = await screen.findByRole("link", { name: "Open the email's link" });
    const first = link.getAttribute("href");
    expect(first).toMatch(/^\/verify-email\?token=/);

    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await user.click(screen.getByRole("button", { name: "Send the link again" }));
      expect(await screen.findByText("We sent a new link. Only the newest link works.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /You can send another in \d+ seconds/ })).toBeDisabled();
      await waitFor(() => expect(screen.getByRole("link", { name: "Open the email's link" }).getAttribute("href")).not.toBe(first));
      await act(async () => vi.advanceTimersByTime(61_000));
      expect(await screen.findByRole("button", { name: "Send the link again" })).toBeEnabled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("works without an address too", () => {
    at("/check-email");
    renderWithApp(<CheckEmail />);
    expect(screen.getByText(/We sent a link to your email address/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send the link again" })).not.toBeInTheDocument();
  });
});

describe("VerifyEmail", () => {
  it("confirms the email from the link, once", async () => {
    await api.registerUser({ email: "eva@example.com", password: "secret-123", firstName: "E", lastName: "K" });
    const verify = vi.spyOn(api, "verifyEmail");
    at(`/verify-email?token=${demoInbox("eva@example.com")!.token}`);
    renderWithApp(<VerifyEmail />);
    expect(screen.getByRole("status")).toHaveTextContent("Confirming your email");
    expect(await screen.findByRole("heading", { name: "Your email is confirmed" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(verify).toHaveBeenCalledTimes(1);
  });

  it("explains a used or broken link and sends a new one", async () => {
    await api.registerUser({ email: "eva@example.com", password: "secret-123", firstName: "E", lastName: "K" });
    at("/verify-email?token=nope");
    const { user } = renderWithApp(<VerifyEmail />);
    expect(await screen.findByRole("heading", { name: "This link doesn't work any more" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your email"), "eva@example.com");
    await user.click(screen.getByRole("button", { name: "Send me a new link" }));
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith("/check-email?email=eva%40example.com"));
  });

  it("handles a missing token and other failures", async () => {
    at("/verify-email");
    const { unmount } = renderWithApp(<VerifyEmail />);
    expect(screen.getByRole("heading", { name: "This link doesn't work any more" })).toBeInTheDocument();
    unmount();
    vi.spyOn(api, "verifyEmail").mockRejectedValueOnce(new ApiError(500));
    at("/verify-email?token=x");
    renderWithApp(<VerifyEmail />);
    expect(await screen.findByRole("heading", { name: "That didn't work" })).toBeInTheDocument();
  });
});

describe("password reset", () => {
  it("sends a link without saying whether the account exists", async () => {
    const { user } = renderWithApp(<ForgotPasswordForm />);
    await user.click(screen.getByRole("button", { name: "Send me a link" }));
    expect(screen.getByLabelText("Your email")).toHaveAccessibleDescription("Enter your email address.");
    await user.type(screen.getByLabelText("Your email"), "marko@jobseeker.example");
    await user.click(screen.getByRole("button", { name: "Send me a link" }));
    expect(await screen.findByText(/If there's an account for/)).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Open the email's link" })).toHaveAttribute("href", expect.stringMatching(/^\/reset-password\?token=/));
    await user.click(screen.getByRole("button", { name: "Use another email address" }));
    expect(screen.getByLabelText("Your email")).toBeInTheDocument();
  });

  it("chooses a new password with the link, checking both match", async () => {
    await api.forgotPassword("marko@jobseeker.example");
    at(`/reset-password?token=${demoInbox("marko@jobseeker.example")!.token}`);
    const { user } = renderWithApp(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("New password"), "brand-new-1");
    await user.type(screen.getByLabelText("Type it again"), "brand-new-2");
    await user.click(screen.getByRole("button", { name: "Save the new password" }));
    expect(screen.getByLabelText("Type it again")).toHaveAccessibleDescription("The two passwords are different.");
    await user.clear(screen.getByLabelText("Type it again"));
    await user.type(screen.getByLabelText("Type it again"), "brand-new-1");
    await user.click(screen.getByRole("button", { name: "Save the new password" }));
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/login"));
    await logInAs("marko@jobseeker.example", "brand-new-1");
  });

  it("explains a link that no longer works", async () => {
    at("/reset-password?token=old");
    const { user } = renderWithApp(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("New password"), "brand-new-1");
    await user.type(screen.getByLabelText("Type it again"), "brand-new-1");
    await user.click(screen.getByRole("button", { name: "Save the new password" }));
    expect(await screen.findByText("This link doesn't work any more")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Send me a new link" })).toHaveAttribute("href", "/forgot-password");
  });

  it("shows the toggle that reveals the password", async () => {
    at("/reset-password?token=x");
    const { user } = renderWithApp(<ResetPasswordForm />);
    const field = screen.getByLabelText("New password");
    expect(field).toHaveAttribute("type", "password");
    await user.click(screen.getAllByRole("button", { name: "Show password" })[0]);
    expect(field).toHaveAttribute("type", "text");
    expect(screen.getAllByRole("button", { name: "Hide password" })[0]).toHaveAttribute("aria-pressed", "true");
  });
});
