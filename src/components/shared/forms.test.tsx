import { screen, waitFor, within } from "@testing-library/react";
import { cloneElement, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { BackLink } from "@/components/shared/back-link";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { Notice } from "@/components/shared/notice";
import { Pagination } from "@/components/shared/pagination";
import { SkillInput } from "@/components/shared/skill-input";
import { Input } from "@/components/ui/input";
import { SearchX } from "lucide-react";
import { at, navigation } from "@/test/navigation";
import { renderWithApp } from "@/test/render";
import { RouteTracker } from "@/components/layout/route-tracker";
import { useRouteHistory } from "@/stores/route-history";

describe("Field", () => {
  it("ties the label, hint and problem to the control", () => {
    renderWithApp(
      <Field label="City" hint="Where the work is." error="Enter a city." optional>
        {(control) => <Input {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText("City(optional)");
    expect(input).toHaveAccessibleDescription("Enter a city. Where the work is.");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });
});

describe("SkillInput", () => {
  function Skills({ max }: { max?: number }) {
    const [skills, setSkills] = useState(["Java"]);
    return <SkillInput id="skills" aria-describedby="x" value={skills} onChange={setSkills} max={max} />;
  }

  it("adds skills with Enter or the button, ignoring repeats in other capitals", async () => {
    const { user } = renderWithApp(<Skills />);
    const input = screen.getByRole("combobox");
    await user.type(input, "SQL{Enter}");
    await user.type(input, "  docker ");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.type(input, "java{Enter}");
    const added = screen.getByRole("list", { name: "Added skills" });
    expect(within(added).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "JavaRemove Java", "SQLRemove SQL", "dockerRemove docker",
    ]);
    expect(input).toHaveValue("");
  });

  it("suggests skills the site knows", async () => {
    const { user, container } = renderWithApp(<Skills />);
    await user.type(screen.getByRole("combobox"), "Spr");
    await waitFor(() => expect(container.querySelectorAll("datalist option")).not.toHaveLength(0));
    expect([...container.querySelectorAll("datalist option")].map((option) => option.getAttribute("value"))).toContain("Spring Boot");
  });

  it("removes a skill, and stops at the maximum", async () => {
    const { user } = renderWithApp(<Skills max={2} />);
    await user.type(screen.getByRole("combobox"), "Go{Enter}");
    expect(screen.getByRole("combobox")).toBeDisabled();
    expect(screen.getByRole("combobox")).toHaveAttribute("placeholder", "You've added 2 skills");
    await user.click(screen.getByRole("button", { name: "Remove Java" }));
    await waitFor(() => expect(screen.queryByText("Java")).not.toBeInTheDocument());
    expect(screen.getByRole("combobox")).toBeEnabled();
  });
});

describe("Pagination", () => {
  it("shows only the way that exists", () => {
    const hrefFor = (page: number) => `/x?page=${page}`;
    const { rerender } = renderWithApp(<Pagination page={0} totalPages={3} hrefFor={hrefFor} />);
    expect(screen.queryByRole("link", { name: "Previous page" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute("href", "/x?page=1");
    rerender(<Pagination page={2} totalPages={3} hrefFor={hrefFor} />);
    expect(screen.getByRole("link", { name: "Previous page" })).toHaveAttribute("href", "/x?page=1");
    expect(screen.queryByRole("link", { name: "Next page" })).not.toBeInTheDocument();
    expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
    rerender(<Pagination page={0} totalPages={1} hrefFor={hrefFor} />);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});

describe("BackLink", () => {
  it("opens the page it names when someone came from elsewhere", async () => {
    useRouteHistory.setState({ previous: "/companies/1", current: "/jobs/1" });
    const { user } = renderWithApp(<BackLink fallback="/jobs">Back to the jobs</BackLink>);
    const link = screen.getByRole("link", { name: "Back to the jobs" });
    expect(link).toHaveAttribute("href", "/jobs");
    await user.click(link);
    expect(navigation.back).not.toHaveBeenCalled();
  });

  it("goes back, keeping the search, when that page was the previous one", async () => {
    useRouteHistory.setState({ previous: "/jobs", current: "/jobs/1" });
    const { user } = renderWithApp(<BackLink fallback="/jobs">Back to the jobs</BackLink>);
    await user.click(screen.getByRole("link", { name: "Back to the jobs" }));
    expect(navigation.back).toHaveBeenCalledOnce();
  });

  it("is told about every page change", () => {
    useRouteHistory.setState({ previous: null, current: null });
    renderWithApp(<RouteTracker />);
    expect(useRouteHistory.getState()).toMatchObject({ previous: null, current: "/" });
    useRouteHistory.getState().visit("/jobs");
    useRouteHistory.getState().visit("/jobs");
    expect(useRouteHistory.getState()).toMatchObject({ previous: "/", current: "/jobs" });
  });

  it("starts a newly opened page at its top, but not a page reached with Back", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    at("/jobs");
    const tracker = <RouteTracker />;
    // A copy each time: React skips an element it has already shown.
    const { rerender } = renderWithApp(tracker);
    expect(scrollTo).not.toHaveBeenCalled();

    at("/jobs/1");
    rerender(cloneElement(tracker));
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);

    window.history.replaceState(null, "", "/jobs");
    window.dispatchEvent(new PopStateEvent("popstate"));
    at("/jobs");
    rerender(cloneElement(tracker));
    expect(scrollTo).toHaveBeenCalledOnce();
    window.history.replaceState(null, "", "/");
  });
});

describe("Notice and EmptyState", () => {
  it("carry their meaning in words", () => {
    renderWithApp(
      <>
        <Notice tone="danger" role="alert" title="Problem">Details</Notice>
        <EmptyState icon={SearchX} title="Nothing here" action={<button type="button">Do it</button>}>
          Why
        </EmptyState>
      </>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("ProblemDetails");
    expect(screen.getByRole("heading", { name: "Nothing here" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Do it" })).toBeInTheDocument();
  });
});
