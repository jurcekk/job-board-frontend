import { act, screen, waitFor, within } from "@testing-library/react";
import { cloneElement, type ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { ApplyFlow } from "@/features/apply/apply-flow";
import { api } from "@/lib/api/endpoints";
import { demoJob } from "@/test/demo-data";
import { fakePdf, pdfFile } from "@/test/files";
import { at, navigation } from "@/test/navigation";
import { logInAs, renderWithApp } from "@/test/render";

/** Renders the flow and lets its step links change the address, like the real router. */
function renderFlow(ui: ReactElement) {
  const rendered = renderWithApp(ui);
  const go = (url: string) => {
    at(url);
    // Later, as a router does (the page may still be rendering), and as a copy, so React doesn't skip the
    // update as it does for the very same element.
    setTimeout(() => act(() => rendered.rerender(cloneElement(ui))));
  };
  navigation.push.mockImplementation(go);
  navigation.replace.mockImplementation(go);
  return rendered;
}

describe("ApplyFlow", () => {
  it("walks through the three steps and sends the application with the letter", async () => {
    await logInAs("seeker");
    const job = demoJob("Engineering Team Lead");
    at(`/jobs/${job.id}/apply`);
    const { user } = renderFlow(<ApplyFlow id={job.id} />);

    expect(await screen.findByRole("heading", { name: "Apply for this job" })).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
    expect(screen.getByText("We'll send this CV with your application:")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(navigation.push).toHaveBeenLastCalledWith(`/jobs/${job.id}/apply?step=1`);

    expect(await screen.findByText("Step 2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your letter (optional)"), "I led a team of six.");
    expect(screen.getByText("20 of 5,000 characters")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Step 3 of 3")).toBeInTheDocument();
    expect(screen.getAllByRole("definition").map((cell) => cell.textContent)).toContain("I led a team of six.");
    expect(screen.getByText(/sees your name, email, phone number and CV/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Send my application" }));

    expect(await screen.findByRole("heading", { name: "Your application is on its way" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "See your applications" })).toHaveAttribute("href", "/me/applications");
    const sent = (await api.myApplications()).find((row) => row.job.id === job.id);
    expect(sent).toMatchObject({ status: "APPLIED", coverLetter: "I led a team of six." });
    expect(sessionStorage.getItem(`jobboard-letter-${job.id}`)).toBeNull();
  });

  it("goes back a step, and keeps a half-written letter after a reload", async () => {
    await logInAs("seeker");
    const job = demoJob("Engineering Team Lead");
    at(`/jobs/${job.id}/apply?step=1`);
    const { user, unmount } = renderFlow(<ApplyFlow id={job.id} />);
    await user.type(await screen.findByLabelText("Your letter (optional)"), "Dear team");
    unmount();

    renderFlow(<ApplyFlow id={job.id} />);
    expect(await screen.findByLabelText("Your letter (optional)")).toHaveValue("Dear team");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(navigation.push).toHaveBeenLastCalledWith(`/jobs/${job.id}/apply`);
  });

  it("asks for a CV first, checks the file, and only then lets you go on", async () => {
    await logInAs("marko@jobseeker.example");
    const job = demoJob("Engineering Team Lead");
    // A step typed into the address doesn't skip the CV.
    at(`/jobs/${job.id}/apply?step=2`);
    const { user } = renderFlow(<ApplyFlow id={job.id} />);

    expect(await screen.findByText("Step 1 of 3")).toBeInTheDocument();
    expect(navigation.replace).toHaveBeenCalledWith(`/jobs/${job.id}/apply`);
    expect(screen.getByText(/Upload it once and it's ready for every job/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    const input = screen.getByLabelText("Choose a PDF file");
    await user.upload(input, new File(["hi"], "cv.docx"));
    expect(screen.getByText("This isn't a PDF file. Please choose a PDF.")).toBeInTheDocument();

    await user.upload(input, fakePdf());
    expect(await screen.findByText("The CV must be a PDF file.")).toBeInTheDocument();

    await user.upload(input, pdfFile("marko-cv.pdf"));
    expect(await screen.findByText("Your CV is uploaded.")).toBeInTheDocument();
    expect(await screen.findByText("marko-cv.pdf")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("says so when the job seeker already applied", async () => {
    await logInAs("seeker");
    const job = demoJob("Data Engineer");
    renderWithApp(<ApplyFlow id={job.id} />);
    expect(await screen.findByText(/^You applied on/)).toBeInTheDocument();
    expect(screen.queryByText("Step 1 of 3")).not.toBeInTheDocument();
  });

  it("says when the job is closed or doesn't exist", async () => {
    await logInAs("seeker");
    // Closed jobs are hidden from job seekers, like jobs that never existed.
    const closed = demoJob("UX/UI Designer", 1);
    const { unmount } = renderWithApp(<ApplyFlow id={closed.id} />);
    expect(await screen.findByRole("heading", { name: "This job isn't available" })).toBeInTheDocument();
    unmount();

    renderWithApp(<ApplyFlow id={999_999} />);
    expect(await screen.findByRole("heading", { name: "This job isn't available" })).toBeInTheDocument();
  });

  it("shows the backend's answer when sending fails", async () => {
    await logInAs("seeker");
    const job = demoJob("Engineering Team Lead");
    at(`/jobs/${job.id}/apply?step=2`);
    const { user } = renderFlow(<ApplyFlow id={job.id} />);
    await screen.findByText("Step 3 of 3");
    // Someone applies from another tab in the meantime.
    await api.apply(job.id, { coverLetter: null });
    await user.click(screen.getByRole("button", { name: "Send my application" }));
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("You've already applied to this job.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Send my application" })).toBeEnabled());
  });
});
