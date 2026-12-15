import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MyApplicationsPage } from "@/features/applications/my-applications-page";
import { MyInvitationsPage } from "@/features/invitations/my-invitations-page";
import { SavedJobsPage } from "@/features/saved/saved-jobs-page";
import { SeekerHome } from "@/features/seeker-home/seeker-home";
import { api } from "@/lib/api/endpoints";
import { demoJob } from "@/test/demo-data";
import { logInAs, renderWithApp } from "@/test/render";

const card = (name: string | RegExp) => screen.getByRole("article", { name });

describe("MyApplicationsPage", () => {
  it("shows where each application is, in words and as steps", async () => {
    await logInAs("seeker");
    renderWithApp(<MyApplicationsPage />);
    await screen.findByRole("heading", { name: "Data Engineer" });

    const seen = card("Data Engineer");
    expect(within(seen).getByRole("list", { name: "How far your application for Data Engineer is" })).toHaveTextContent(
      "Sent (done)Seen by the company (done)Their answer (not yet)",
    );
    expect(within(seen).getByText("Your letter")).toBeInTheDocument();
    expect(within(card("DevOps Engineer")).getByText("Good news!")).toBeInTheDocument();
    expect(within(card("Product Manager")).getByText(/They chose someone else this time/)).toBeInTheDocument();
    // The backend no longer says which job it was, and there's no page to link to.
    const removed = card("A job that was removed");
    expect(within(removed).getByText(/The company removed this job/)).toBeInTheDocument();
    expect(within(removed).queryByRole("link", { name: "A job that was removed" })).not.toBeInTheDocument();
  });

  it("filters waiting and finished applications", async () => {
    await logInAs("seeker");
    const { user } = renderWithApp(<MyApplicationsPage />);
    await screen.findByRole("heading", { name: "Data Engineer" });
    await user.click(screen.getByRole("radio", { name: /^Waiting/ }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "DevOps Engineer" })).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Data Engineer" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /^Finished/ }));
    expect(await screen.findByRole("heading", { name: "DevOps Engineer" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Data Engineer" })).not.toBeInTheDocument());
  });

  it("withdraws an application after asking", async () => {
    await logInAs("seeker");
    const { user } = renderWithApp(<MyApplicationsPage />);
    await screen.findByRole("heading", { name: "Data Engineer" });
    await user.click(screen.getByRole("button", { name: "Withdraw your application for Data Engineer" }));
    const question = await screen.findByRole("alertdialog", { name: "Withdraw this application?" });
    await user.click(within(question).getByRole("button", { name: "Yes, withdraw it" }));
    expect(await screen.findByText("Your application is withdrawn.")).toBeInTheDocument();
    await waitFor(() => expect(within(card("Data Engineer")).getByText(/You withdrew this application/)).toBeInTheDocument());
    expect(within(card("Data Engineer")).getByRole("link", { name: "See the job" })).toHaveAttribute("href", `/jobs/${demoJob("Data Engineer").id}`);
  });

  it("shows how to start when there are no applications", async () => {
    await logInAs("marko@jobseeker.example");
    renderWithApp(<MyApplicationsPage />);
    expect(await screen.findByRole("heading", { name: "You haven't applied to any jobs yet" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find jobs" })).toHaveAttribute("href", "/jobs");
  });
});

describe("SavedJobsPage", () => {
  it("lists open jobs first and closed ones apart, and un-saves with undo", async () => {
    await logInAs("seeker");
    const { user } = renderWithApp(<SavedJobsPage />);
    expect(await screen.findByText("3 jobs you want to look at again.")).toBeInTheDocument();
    const closed = screen.getByRole("region", { name: "No longer taking applications" });
    expect(within(closed).getByRole("heading", { name: "Customer Support Agent" })).toBeInTheDocument();

    const [first] = screen.getAllByRole("button", { name: /^Saved Java Backend Developer/ });
    await user.click(first);
    expect(await screen.findByText("Removed from your saved jobs.")).toBeInTheDocument();
    expect(await screen.findByText("2 jobs you want to look at again.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(await screen.findByText("3 jobs you want to look at again.")).toBeInTheDocument();
  });

  it("explains how to save jobs when nothing is saved", async () => {
    await logInAs("marko@jobseeker.example");
    renderWithApp(<SavedJobsPage />);
    expect(await screen.findByRole("heading", { name: "Nothing saved yet" })).toBeInTheDocument();
  });
});

describe("MyInvitationsPage", () => {
  it("puts new invitations first, with the company's message and a way to apply", async () => {
    await logInAs("seeker");
    renderWithApp(<MyInvitationsPage />);
    const backend = demoJob("Java Backend Developer");
    const fresh = await screen.findByRole("article", { name: "Java Backend Developer" });
    expect(screen.getAllByRole("article")[0]).toBe(fresh);
    expect(within(fresh).getByText(/fits our team well/)).toBeInTheDocument();
    expect(within(fresh).getByText("New")).toBeInTheDocument();
    expect(within(fresh).getByRole("link", { name: "Apply" })).toHaveAttribute("href", `/jobs/${backend.id}/apply`);
    expect(within(card("Data Analyst")).getByText("Declined")).toBeInTheDocument();
  });

  it("says no to an invitation after asking", async () => {
    await logInAs("seeker");
    const { user } = renderWithApp(<MyInvitationsPage />);
    await screen.findByRole("article", { name: "Java Backend Developer" });
    await user.click(screen.getByRole("button", { name: "Say no to the invitation for Java Backend Developer" }));
    const question = await screen.findByRole("alertdialog", { name: "Say no to this invitation?" });
    await user.click(within(question).getByRole("button", { name: "Yes, say no" }));
    expect(await screen.findByText("You said no to the invitation.")).toBeInTheDocument();
    await waitFor(async () => expect((await api.myInvitations()).every((row) => row.status !== "PENDING")).toBe(true));
  });

  it("warns that hidden profiles get no invitations", async () => {
    await logInAs("marko@jobseeker.example");
    renderWithApp(<MyInvitationsPage />);
    expect(await screen.findByRole("heading", { name: "No invitations yet" })).toBeInTheDocument();
    expect(await screen.findByText("Companies can't find you right now")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Change this on your profile" })).toHaveAttribute("href", "/me/profile#visibility");
  });
});

describe("SeekerHome", () => {
  it("greets, counts what needs attention and suggests jobs", async () => {
    await logInAs("seeker");
    renderWithApp(<SeekerHome />);
    expect(await screen.findByRole("heading", { name: "Hello, Anna" })).toBeInTheDocument();
    expect(await screen.findByText("1 new invitation")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Saved jobs\s*3 jobs saved$/ })).toHaveAttribute("href", "/me/saved");
    expect(screen.getByRole("heading", { name: "Your profile is ready" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "New jobs that ask for Java" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See all of them" })).toHaveAttribute("href", "/jobs?skills=Java");
  });

  it("lists the steps still to do, with links", async () => {
    await logInAs("marko@jobseeker.example");
    renderWithApp(<SeekerHome />);
    expect(await screen.findByRole("heading", { name: "Get your profile ready" })).toBeInTheDocument();
    expect(screen.getByText("3 of 5 done")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Upload your CV/ })).toHaveAttribute("href", "/me/profile#cv");
    expect(screen.getByText(/Nothing yet. When you apply to a job/)).toBeInTheDocument();
  });
});
