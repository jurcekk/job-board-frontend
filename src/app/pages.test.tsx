import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ErrorPage from "@/app/error";
import ImprintPage from "@/app/imprint/page";
import NotFound from "@/app/not-found";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { renderWithApp } from "@/test/render";

describe("NotFound", () => {
  it("says the page isn't here and offers a way on", () => {
    renderWithApp(<NotFound />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("This page isn't here");
    expect(screen.getByRole("link", { name: "Find jobs" })).toHaveAttribute("href", "/jobs");
    expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  });
});

describe("ErrorPage", () => {
  it("explains without technical details and can try again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    const { user } = renderWithApp(<ErrorPage error={new Error("Cannot read properties of undefined")} retry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Something went wrong on our side/);
    expect(screen.getByRole("alert")).not.toHaveTextContent(/undefined/);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("legal pages", () => {
  it("say they aren't finished while the operator's details are missing, and mark each gap", () => {
    renderWithApp(<ImprintPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Imprint" })).toBeInTheDocument();
    expect(screen.getByText("This page isn't finished")).toBeInTheDocument();
    expect(screen.getByText("[fill in: legal name of the operator]").tagName).toBe("MARK");
  });

  it("link to the settings, where people delete their account themselves", () => {
    renderWithApp(<PrivacyPage />);
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
    renderWithApp(<TermsPage />);
    expect(screen.getByRole("heading", { name: "Reporting illegal content" })).toBeInTheDocument();
  });
});
