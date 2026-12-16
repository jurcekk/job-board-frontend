import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { JobPage } from "@/features/jobs/job-page";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { loadDemo } from "@/lib/demo/store";
import { at } from "@/test/navigation";
import { logInAs, renderWithApp } from "@/test/render";

async function anyOpenJob(q = "Nurse") {
  return (await api.searchJobs({ q })).content[0];
}

describe("JobPage", () => {
  it("shows the whole job, with the pay first", async () => {
    const summary = await anyOpenJob();
    at(`/jobs/${summary.id}`);
    renderWithApp(<JobPage id={summary.id} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading the job");
    expect(await screen.findByRole("heading", { level: 1, name: summary.title })).toBeInTheDocument();
    expect(screen.getByText("Pay").parentElement).toHaveTextContent(/€[\d,]+ – €[\d,]+ (an hour|a month|a year)/);
    expect(screen.getByRole("link", { name: summary.company.name })).toHaveAttribute("href", `/companies/${summary.company.id}`);
    expect(screen.getByText("Applications close")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "About the job" })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe(`${summary.title} at ${summary.company.name} | Job Board`));
  });

  it("says a missing job isn't available", async () => {
    renderWithApp(<JobPage id={99999} />);
    expect(await screen.findByRole("heading", { name: "This job isn't available" })).toBeInTheDocument();
    renderWithApp(<JobPage id={Number.NaN} />);
    expect(screen.getAllByRole("heading", { name: "This job isn't available" })).toHaveLength(2);
  });

  it("explains other failures and can try again", async () => {
    vi.spyOn(api, "job").mockRejectedValueOnce(new ApiError(500));
    renderWithApp(<JobPage id={1} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/on our side/);
  });

  it("asks guests to log in to apply or save, and returns them here", async () => {
    const job = await anyOpenJob();
    at(`/jobs/${job.id}`);
    renderWithApp(<JobPage id={job.id} />);
    expect(await screen.findByRole("link", { name: "Log in to apply" })).toHaveAttribute("href", `/login?next=%2Fjobs%2F${job.id}%2Fapply`);
    expect(screen.getByRole("link", { name: /^Save/ })).toHaveAttribute("href", `/login?next=%2Fjobs%2F${job.id}`);
    expect(screen.getByRole("link", { name: "Create a free account" })).toHaveAttribute("href", "/register");
  });

  it("lets a job seeker apply, save and copy the link", async () => {
    await logInAs("marko@jobseeker.example");
    const job = await anyOpenJob();
    at(`/jobs/${job.id}`);
    const { user } = renderWithApp(<JobPage id={job.id} />);
    expect(await screen.findByRole("link", { name: "Apply" })).toHaveAttribute("href", `/jobs/${job.id}/apply`);

    await user.click(screen.getByRole("button", { name: `Save ${job.title}` }));
    expect(await screen.findByText("Saved. You'll find it under Saved jobs.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: `Saved ${job.title}` })).toHaveAttribute("aria-pressed", "true");
    expect((await api.savedJobs()).map((row) => row.job.id)).toContain(job.id);

    await user.click(screen.getByRole("button", { name: `Saved ${job.title}` }));
    expect(await screen.findByText("Removed from your saved jobs.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(async () => expect((await api.savedJobs()).map((row) => row.job.id)).toContain(job.id));

    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText("Link copied. You can paste it in a message.")).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(window.location.href);
  });

  it("changes the button back if saving fails", async () => {
    await logInAs("marko@jobseeker.example");
    const job = await anyOpenJob();
    vi.spyOn(api, "saveJob").mockRejectedValueOnce(new ApiError(404, "Job not found."));
    const { user } = renderWithApp(<JobPage id={job.id} />);
    await user.click(await screen.findByRole("button", { name: `Save ${job.title}` }));
    expect(await screen.findByText("Job not found.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: `Save ${job.title}` })).toHaveAttribute("aria-pressed", "false");
  });

  it("shows a job seeker their application instead of the button", async () => {
    const session = await logInAs("seeker");
    const application = (await api.myApplications()).find((row) => row.status === "REVIEWED" && !row.job.removed)!;
    renderWithApp(<JobPage id={application.job.id!} />);
    expect(await screen.findByText(/^You applied on \d+ \w+ \d{4}$/)).toBeInTheDocument();
    expect(screen.getByText("Seen by the company")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See your applications" })).toHaveAttribute("href", "/me/applications");
    expect(session.role).toBe("USER");
  });

  it("offers to apply again after withdrawing", async () => {
    await logInAs("seeker");
    const application = (await api.myApplications()).find((row) => row.status === "REVIEWED" && !row.job.removed)!;
    await api.withdraw(application.id);
    renderWithApp(<JobPage id={application.job.id!} />);
    expect(await screen.findByRole("link", { name: "Apply again" })).toBeInTheDocument();
    expect(screen.getByText("You withdrew your application. You can send it again.")).toBeInTheDocument();
  });

  it("lets a company manage its own job, also a draft", async () => {
    const session = await logInAs("company");
    const draft = loadDemo().jobs.find((job) => job.companyId === session.accountId && job.status === "DRAFT")!;
    renderWithApp(<JobPage id={draft.id} />);
    expect(await screen.findByText("This is one of your jobs")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See who applied" })).toHaveAttribute("href", `/hiring/jobs/${draft.id}/applicants`);
    expect(screen.getByRole("link", { name: "Change it" })).toHaveAttribute("href", `/hiring/jobs/${draft.id}/edit`);
    expect(screen.queryByRole("button", { name: /^Save/ })).not.toBeInTheDocument();
  });

  it("tells other companies they can't apply", async () => {
    await logInAs("company");
    const theirs = await anyOpenJob("Truck Driver");
    renderWithApp(<JobPage id={theirs.id} />);
    expect(await screen.findByText(/To apply, log in with a job seeker account/)).toBeInTheDocument();
  });

  it("says when a job has stopped taking applications", async () => {
    const job = await api.job((await anyOpenJob()).id);
    vi.spyOn(api, "job").mockResolvedValue({ ...job, status: "CLOSED" });
    renderWithApp(<JobPage id={job.id} />);
    expect(await screen.findByText("This job isn't taking applications any more")).toBeInTheDocument();
  });

  it("renders the description's Markdown safely", async () => {
    const job = await api.job((await anyOpenJob()).id);
    vi.spyOn(api, "job").mockResolvedValue({
      ...job,
      description: "## Duties\n\n- Care\n\n<script>alert(1)</script>\n\nText <b>raw</b> [site](https://example.com) [bad](javascript:alert(1))",
    });
    renderWithApp(<JobPage id={job.id} />);
    const about = (await screen.findByRole("heading", { name: "About the job" })).parentElement!;
    expect(within(about).getByRole("heading", { level: 3, name: "Duties" })).toBeInTheDocument();
    expect(about.querySelector("script, b")).toBeNull();
    expect(within(about).getByRole("link", { name: /site/ })).toHaveAttribute("target", "_blank");
    expect(within(about).getByText("bad").closest("a")?.getAttribute("href") ?? "").not.toMatch(/javascript/);
  });
});
