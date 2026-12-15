import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CompanyMark } from "@/components/shared/company-mark";
import { ProblemNote } from "@/components/shared/problem-note";
import { Segmented } from "@/components/shared/segmented";
import { StatusLine } from "@/components/shared/status-line";
import { ApiError, NO_ANSWER } from "@/lib/api/errors";

describe("Segmented", () => {
  function Example() {
    const [value, setValue] = useState<"a" | "b">("a");
    return (
      <Segmented label="Pick one" value={value} onChange={setValue} options={[{ value: "a", label: "First" }, { value: "b", label: "Second" }]} />
    );
  }

  it("is a group of real radio buttons that work by click and arrow keys", async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(screen.getByRole("group", { name: "Pick one" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "First" })).toBeChecked();
    await user.click(screen.getByText("Second"));
    expect(screen.getByRole("radio", { name: "Second" })).toBeChecked();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "First" })).toBeChecked();
  });
});

describe("StatusLine", () => {
  it("tells screen readers which steps are done", () => {
    render(<StatusLine label="Progress" steps={["Sent", "Seen", "Accepted"]} done={2} />);
    const steps = screen.getAllByRole("listitem");
    expect(steps.map((step) => step.textContent)).toEqual(["Sent (done)", "Seen (done)", "Accepted (not yet)"]);
    expect(steps[1]).toHaveAttribute("aria-current", "step");
  });

  it("can end badly, with a cross", () => {
    const { container } = render(<StatusLine label="Progress" steps={["Sent", "Turned down"]} done={2} ending="bad" />);
    expect(container.querySelector(".lucide-x")).not.toBeNull();
  });
});

describe("ProblemNote", () => {
  it("explains the problem and offers to try again", async () => {
    const retry = vi.fn();
    render(<ProblemNote error={new ApiError(NO_ANSWER)} onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/can't reach Job Board/);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("CompanyMark", () => {
  it("shows the logo from the backend, or the initials", () => {
    const { container, rerender } = render(<CompanyMark company={{ id: 6, name: "Northwind Software", logoUrl: "/api/v1/companies/6/logo" }} />);
    expect(container.querySelector("img")).toHaveAttribute("src", "http://api.test/api/v1/companies/6/logo");
    rerender(<CompanyMark company={{ id: 6, name: "Northwind Software", logoUrl: null }} />);
    expect(container).toHaveTextContent("NS");
  });
});
