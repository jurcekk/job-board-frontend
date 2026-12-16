import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApplicantsPage } from "@/features/company/applicants-page";
import { ApplicationPage } from "@/features/company/application-page";
import { CompanyProfilePage } from "@/features/company/company-profile-page";
import { EditJobPage, NewJobPage } from "@/features/company/job-pages";
import { MyJobsPage } from "@/features/company/my-jobs-page";
import { CompanyHome } from "@/features/company-home/company-home";
import { api } from "@/lib/api/endpoints";
import { addDays, formatDay, today } from "@/lib/dates";
import * as download from "@/lib/download";
import { useJobDrafts } from "@/stores/job-drafts";
import { demoJob } from "@/test/demo-data";
import { pngFile } from "@/test/files";
import { navigation } from "@/test/navigation";
import { logInAs, renderWithApp } from "@/test/render";

const article = (name: string) => screen.getByRole("article", { name });
/** Northwind has two jobs of each title, so its jobs are found by id. */
const jobCard = (id: number) => document.getElementById(`job-${id}`)!.closest("article")!;

describe("MyJobsPage", () => {
  it("shows each job's state in words and how many people applied", async () => {
    await logInAs("company");
    renderWithApp(<MyJobsPage />);
    await screen.findByRole("heading", { name: "Our jobs" });
    await screen.findAllByRole("article");
    expect(within(jobCard(72)).getByText("Open")).toBeInTheDocument();
    expect(within(jobCard(44)).getByText("1 applicant")).toBeInTheDocument();
    // Job 42's two applications haven't been opened yet.
    expect(within(jobCard(42)).getByText("2 applicants")).toBeInTheDocument();
    expect(within(jobCard(42)).getByText("2 new")).toBeInTheDocument();
    expect(within(jobCard(72)).getByText("0 applicants")).toBeInTheDocument();
    expect(within(jobCard(75)).getByText("Draft")).toBeInTheDocument();
    expect(within(jobCard(74)).getByText("Closed")).toBeInTheDocument();
    expect(within(jobCard(73)).getByText("Last day passed")).toBeInTheDocument();
    // A draft has nobody to show yet.
    expect(within(jobCard(75)).queryByRole("link", { name: /See who applied/ })).not.toBeInTheDocument();
  });

  it("filters by state", async () => {
    await logInAs("company");
    const { user } = renderWithApp(<MyJobsPage />);
    await screen.findAllByRole("article");
    await user.click(screen.getByRole("radio", { name: /^Drafts/ }));
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(1));
    expect(article("Accountant")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /^Closed/ }));
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(2));
  });

  it("publishes a draft, closes an open job and deletes one, each after asking", async () => {
    await logInAs("company");
    const { user } = renderWithApp(<MyJobsPage />);
    await screen.findAllByRole("article");

    await user.click(within(jobCard(75)).getByRole("button", { name: "Publish Accountant" }));
    let question = await screen.findByRole("alertdialog", { name: "Publish “Accountant”?" });
    // The sample dates are relative to today, so the expected date is too.
    expect(question).toHaveTextContent(`apply until ${formatDay(demoJob("Accountant", 1).expirationDate)}`);
    await user.click(within(question).getByRole("button", { name: "Yes, publish it" }));
    expect(await screen.findByText("The job is published.")).toBeInTheDocument();
    await waitFor(() => expect(within(jobCard(75)).getByText("Open")).toBeInTheDocument());

    await user.click(within(jobCard(42)).getByRole("button", { name: "Close Java Backend Developer" }));
    question = await screen.findByRole("alertdialog", { name: "Close “Java Backend Developer”?" });
    await user.click(within(question).getByRole("button", { name: "Yes, close it" }));
    expect(await screen.findByText("The job is closed.")).toBeInTheDocument();
    await waitFor(() => expect(within(jobCard(42)).getByText("Closed")).toBeInTheDocument());

    await user.click(within(jobCard(75)).getByRole("button", { name: "Delete Accountant" }));
    question = await screen.findByRole("alertdialog", { name: "Delete “Accountant” for good?" });
    await user.click(within(question).getByRole("button", { name: "Yes, delete it" }));
    expect(await screen.findByText("The job is deleted.")).toBeInTheDocument();
    await waitFor(() => expect(document.getElementById("job-75")).toBeNull());
  });

  it("says what's missing before jobs can be published", async () => {
    await logInAs("company");
    const company = await api.myCompany();
    await api.updateMyCompany({ ...company, description: null, industryId: company.industry?.id ?? null, country: "DE" });
    renderWithApp(<MyJobsPage />);
    expect(await screen.findByText("Before you can publish jobs")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "your company profile" })).toHaveAttribute("href", "/hiring/profile");
  });
});

describe("NewJobPage", () => {
  async function openForm() {
    await logInAs("company");
    const rendered = renderWithApp(<NewJobPage />);
    await screen.findByLabelText("Job title");
    return rendered;
  }

  it("checks each step before going on, then publishes", async () => {
    const { user } = await openForm();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Give the job a title.")).toBeInTheDocument();
    expect(screen.getByText("Choose a category.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Job title"), "Night nurse");
    await user.selectOptions(screen.getByLabelText("Kind of work"), screen.getAllByRole("option")[1]);
    await user.selectOptions(screen.getByLabelText("Hours and contract"), "Part-time");
    await user.selectOptions(screen.getByLabelText("Experience needed"), "Experienced");
    // On small screens the preview is a button away, and follows what's typed.
    await user.click(screen.getByRole("button", { name: "Preview" }));
    const preview = await screen.findByRole("dialog", { name: "Preview" });
    expect(within(preview).getByRole("heading", { name: "Night nurse" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Step 2 of 4")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "At the workplace" }));
    await user.clear(screen.getByLabelText("City"));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Enter the city where the work happens.")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Work from home" }));
    expect(screen.getByLabelText(/City/)).toHaveAccessibleDescription("Not needed when the work is from home.");
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Step 3 of 4")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Lowest"), "3000");
    await user.type(screen.getByLabelText("Highest"), "2000");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("The highest pay can't be lower than the lowest pay.")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Highest"));
    await user.type(screen.getByLabelText("Highest"), "3600");
    await user.type(screen.getByRole("combobox"), "Patient Care{Enter}");
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Step 4 of 4")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start from an example" }));
    expect((screen.getByLabelText("About the job") as HTMLTextAreaElement).value).toContain("## About us");
    const date = screen.getByLabelText("Last day to apply");
    await user.clear(date);
    await user.type(date, addDays(today(), 90));
    await user.click(screen.getByRole("button", { name: "Publish now" }));
    expect(await screen.findByText(/^Choose a date between tomorrow and/)).toBeInTheDocument();
    await user.clear(date);
    await user.type(date, addDays(today(), 20));
    await user.click(screen.getByRole("button", { name: "Publish now" }));

    expect(await screen.findByText("The job is published. Job seekers can find it now.")).toBeInTheDocument();
    expect(navigation.push).toHaveBeenCalledWith("/hiring/jobs");
    const created = (await api.myJobs()).find((job) => job.title === "Night nurse");
    expect(created).toMatchObject({ status: "PUBLISHED", workMode: "REMOTE", employmentType: "PART_TIME", city: null });
    expect(useJobDrafts.getState().drafts).toEqual({});
  });

  it("keeps what was typed after a reload, until it's thrown away", async () => {
    const { user, unmount } = await openForm();
    await user.type(screen.getByLabelText("Job title"), "Baker");
    unmount();

    const again = renderWithApp(<NewJobPage />);
    expect(await screen.findByLabelText("Job title")).toHaveValue("Baker");
    expect(screen.getByText(/^We kept what you typed/)).toBeInTheDocument();
    await again.user.click(screen.getByRole("button", { name: "Start over with an empty form" }));
    expect(screen.getByLabelText("Job title")).toHaveValue("");
    expect(screen.queryByText(/^We kept what you typed/)).not.toBeInTheDocument();
  });

  it("saves a draft when the company profile isn't ready for publishing", async () => {
    await logInAs("company");
    const company = await api.myCompany();
    await api.updateMyCompany({ ...company, description: null, industryId: company.industry?.id ?? null, country: "DE" });
    const job = await api.job(demoJob("Java Backend Developer").id);
    const { description: _d, skills: _s, createdAt: _c, updatedAt: _u, ...rest } = job;
    const values = { ...rest, title: "Draft only", categoryId: job.category.id, description: "Hello", skills: [], salary: job.salary, expirationDate: addDays(today(), 10) };
    act(() => useJobDrafts.getState().keep(`${company.id}:new`, values, 3));

    const { user } = renderWithApp(<NewJobPage />);
    expect(await screen.findByText("Before you can publish")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publish now" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Save as a draft" }));
    expect(await screen.findByText("The job is saved as a draft. Only you can see it.")).toBeInTheDocument();
    expect((await api.myJobs()).find((row) => row.title === "Draft only")?.status).toBe("DRAFT");
  });
});

describe("EditJobPage", () => {
  it("loads the job and saves changes", async () => {
    await logInAs("company");
    const job = demoJob("Java Backend Developer");
    const { user } = renderWithApp(<EditJobPage id={job.id} />);
    expect(await screen.findByRole("heading", { name: "Change “Java Backend Developer”" })).toBeInTheDocument();
    const title = screen.getByLabelText("Job title");
    await user.clear(title);
    await user.type(title, "Java Developer");
    for (const step of [2, 3, 4]) {
      await user.click(screen.getByRole("button", { name: "Next" }));
      await screen.findByText(`Step ${step} of 4`);
    }
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Your changes are saved.")).toBeInTheDocument();
    expect((await api.job(job.id)).title).toBe("Java Developer");
  });

  it("says when the job isn't the company's", async () => {
    await logInAs("company");
    renderWithApp(<EditJobPage id={999_999} />);
    expect(await screen.findByRole("heading", { name: "This job isn't available" })).toBeInTheDocument();
  });
});

describe("ApplicantsPage and ApplicationPage", () => {
  it("lists who applied, newest first, linking to each application", async () => {
    await logInAs("company");
    const job = demoJob("Java Backend Developer");
    renderWithApp(<ApplicantsPage jobId={job.id} />);
    const links = await screen.findAllByRole("link", { name: /Applied/ });
    expect(links.map((link) => link.textContent)).toEqual([expect.stringMatching(/Jonas .*New$/), expect.stringMatching(/Sofia .*New$/)]);
    expect(links[0].getAttribute("href")).toMatch(/^\/hiring\/applications\/\d+$/);
  });

  it("shows an application, which tells the applicant it was seen, and records the answer", async () => {
    vi.spyOn(download, "saveBlob").mockImplementation(() => {});
    await logInAs("company");
    const job = demoJob("Java Backend Developer");
    const [jonas] = await api.applicants(job.id);
    const { user } = renderWithApp(<ApplicationPage id={jonas.id} />);

    expect(await screen.findByRole("heading", { level: 1, name: /^Jonas/ })).toBeInTheDocument();
    expect(screen.getByText(/would part-time be possible/)).toBeInTheDocument();
    expect(screen.getByText("Opened")).toBeInTheDocument();
    expect((await api.applicants(job.id))[0].status).toBe("REVIEWED");

    await user.click(screen.getByRole("button", { name: "Download the CV" }));
    await waitFor(() => expect(download.saveBlob).toHaveBeenCalled());

    await user.click(screen.getByRole("button", { name: "Accept" }));
    expect(await screen.findByText(/sees that you accepted/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accepted" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Not this time" }));
    expect(await screen.findByText(/sees that they weren't selected/)).toBeInTheDocument();
    expect((await api.applicants(job.id))[0].status).toBe("REJECTED");
  });

  it("explains a missing application", async () => {
    await logInAs("company");
    renderWithApp(<ApplicationPage id={999_999} />);
    expect(await screen.findByText("This application isn't here")).toBeInTheDocument();
  });
});

describe("CompanyProfilePage", () => {
  it("saves the details, checking the website first", async () => {
    await logInAs("company");
    const { user } = renderWithApp(<CompanyProfilePage />);
    const website = await screen.findByLabelText(/Website/);
    await user.clear(website);
    await user.type(website, "northwind.example");
    await user.click(screen.getByRole("button", { name: "Save the profile" }));
    expect(await screen.findByText(/A web address starts with https:\/\//)).toBeInTheDocument();
    await user.clear(website);
    await user.type(website, "https://northwind.example/jobs");
    await user.selectOptions(screen.getByLabelText(/Size/), "11–50 people");
    await user.click(screen.getByRole("button", { name: "Save the profile" }));
    expect(await screen.findByText("Your company profile is saved.")).toBeInTheDocument();
    expect(await api.myCompany()).toMatchObject({ websiteUrl: "https://northwind.example/jobs", companySize: "S_11_50" });
  });

  it("uploads and deletes the logo", async () => {
    await logInAs("company");
    const { user } = renderWithApp(<CompanyProfilePage />);
    await user.upload(await screen.findByLabelText("Choose a picture"), pngFile());
    expect(await screen.findByText("The logo is saved.")).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Delete the logo" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Yes, delete it" }));
    expect(await screen.findByText("The logo is deleted.")).toBeInTheDocument();
    expect((await api.myCompany()).logoUrl).toBeNull();
  });
});

describe("CompanyHome", () => {
  it("greets the company and lists the latest applications", async () => {
    await logInAs("company");
    renderWithApp(<CompanyHome />);
    expect(await screen.findByRole("heading", { name: "Hello, Northwind Software" })).toBeInTheDocument();
    // Counted by the backend over every job: job 42 is an older job, with two applications not opened yet.
    expect(await screen.findByText("2 applications not opened yet")).toBeInTheDocument();
    const latest = screen.getByRole("region", { name: "Latest applications" });
    await waitFor(() => expect(within(latest).getAllByRole("link")[0]).toHaveTextContent(/Java Backend Developer, applied/));
    expect(within(latest).getByText(/^Accountant, applied/)).toBeInTheDocument();
  });
});
