import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfilePage } from "@/features/profile/profile-page";
import { profileSteps } from "@/features/profile/completeness";
import { api } from "@/lib/api/endpoints";
import * as download from "@/lib/download";
import { hugeFile, pdfFile } from "@/test/files";
import { logInAs, renderWithApp } from "@/test/render";

async function openProfile(who: "seeker" | string = "seeker") {
  await logInAs(who);
  const rendered = renderWithApp(<ProfilePage />);
  await screen.findByRole("heading", { name: "My profile" });
  return rendered;
}

const section = (name: string) => screen.getByRole("region", { name });

describe("ProfilePage: details", () => {
  it("saves changed details and says when something isn't saved yet", async () => {
    const { user } = await openProfile();
    const headline = screen.getByLabelText(/What you do, in one line/);
    expect(headline).toHaveValue("Backend developer");
    await user.clear(headline);
    await user.type(headline, "Senior backend developer");
    expect(screen.getByText("You have changes that aren't saved yet.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save my details" }));
    expect(await screen.findByText("Your details are saved.")).toBeInTheDocument();
    expect(screen.queryByText("You have changes that aren't saved yet.")).not.toBeInTheDocument();
    expect((await api.myProfile()).headline).toBe("Senior backend developer");
  });

  it("explains what's wrong before sending", async () => {
    const { user } = await openProfile();
    await user.clear(screen.getByLabelText("First name"));
    await user.type(screen.getByLabelText(/Phone/), "call me");
    await user.click(screen.getByRole("button", { name: "Save my details" }));
    expect(await screen.findByText("Enter your first name.")).toBeInTheDocument();
    expect(screen.getByText(/Enter a phone number with digits only/)).toBeInTheDocument();
    expect(screen.getByLabelText("First name")).toHaveAttribute("aria-invalid", "true");
  });
});

describe("ProfilePage: visibility and skills", () => {
  it("turns being found by companies off and on", async () => {
    const { user } = await openProfile();
    const toggle = screen.getByRole("switch", { name: "Companies can find my profile" });
    expect(toggle).toBeChecked();
    await user.click(toggle);
    expect(await screen.findByText("Companies can't find your profile any more.")).toBeInTheDocument();
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(toggle).toHaveAccessibleDescription(/Only companies you apply to see your profile/);
    expect((await api.myProfile()).profilePublic).toBe(false);
  });

  it("saves each skill change at once", async () => {
    const { user } = await openProfile();
    const skills = section("Skills");
    await user.type(within(skills).getByRole("combobox"), "Docker{Enter}");
    await waitFor(() => expect(within(skills).getByRole("status")).toHaveTextContent("Saved."));
    await user.click(within(skills).getByRole("button", { name: "Remove SQL" }));
    await waitFor(async () => expect((await api.myProfile()).skills).toEqual(["Docker", "Java", "Spring Boot"]));
  });

  it("shows what companies see: no name, no contact details", async () => {
    const { user } = await openProfile();
    await user.click(screen.getByRole("button", { name: "What companies see" }));
    const dialog = await screen.findByRole("dialog", { name: "What companies see" });
    expect(within(dialog).getByText("Backend developer")).toBeInTheDocument();
    expect(within(dialog).getByText("Studio Breg")).toBeInTheDocument();
    expect(within(dialog).queryByText(/Anna|Novak|anna@/)).not.toBeInTheDocument();
  });
});

describe("ProfilePage: work experience and education", () => {
  it("adds a job that is still going on, changes it, and deletes it", async () => {
    const { user } = await openProfile("marko@jobseeker.example");
    const experience = section("Work experience");
    await user.click(within(experience).getByRole("button", { name: "Add a job" }));
    let dialog = await screen.findByRole("dialog", { name: "Add a job" });

    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByText("Enter your job title.")).toBeInTheDocument();
    expect(within(dialog).getByText("Choose a start date.")).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText("Job title"), "Analyst");
    await user.type(within(dialog).getByLabelText("Company"), "Adria Data");
    await user.selectOptions(within(dialog).getByLabelText("Started: month"), "March");
    await user.selectOptions(within(dialog).getByLabelText("Started: year"), "2020");
    expect(within(dialog).getByRole("checkbox", { name: "I still work here" })).toBeChecked();
    expect(within(dialog).queryByLabelText("Ended: month")).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("The job is added to your profile.")).toBeInTheDocument();
    expect(await within(experience).findByText("March 2020 – now")).toBeInTheDocument();

    await user.click(within(experience).getByRole("button", { name: "Change Analyst" }));
    dialog = await screen.findByRole("dialog", { name: "Change this job" });
    expect(within(dialog).getByLabelText("Started: year")).toHaveValue("2020");
    await user.click(within(dialog).getByRole("checkbox", { name: "I still work here" }));
    await user.selectOptions(within(dialog).getByLabelText("Ended: month"), "January");
    await user.selectOptions(within(dialog).getByLabelText("Ended: year"), "2019");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByText("The end date must be after the start date.")).toBeInTheDocument();
    await user.selectOptions(within(dialog).getByLabelText("Ended: year"), "2023");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(experience).findByText("March 2020 – January 2023")).toBeInTheDocument();

    await user.click(within(experience).getByRole("button", { name: "Delete Analyst" }));
    const question = await screen.findByRole("alertdialog", { name: "Delete “Analyst”?" });
    await user.click(within(question).getByRole("button", { name: "Yes, delete it" }));
    expect(await screen.findByText("The job is deleted from your profile.")).toBeInTheDocument();
    await waitFor(() => expect(within(experience).queryByText("Adria Data")).not.toBeInTheDocument());
  });

  it("adds a school and keeps 'No' as the safe answer when deleting", async () => {
    const { user } = await openProfile();
    const education = section("Education");
    await user.click(within(education).getByRole("button", { name: "Add a school" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a school" });
    await user.type(within(dialog).getByLabelText("School or course"), "Evening school");
    await user.selectOptions(within(dialog).getByLabelText("Started: month"), "September");
    await user.selectOptions(within(dialog).getByLabelText("Started: year"), "2021");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(education).findByRole("heading", { name: "Evening school" })).toBeInTheDocument();

    await user.click(within(education).getByRole("button", { name: "Delete Evening school" }));
    const question = await screen.findByRole("alertdialog");
    await user.click(within(question).getByRole("button", { name: "No, keep it" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(within(education).getByRole("heading", { name: "Evening school" })).toBeInTheDocument();
  });
});

describe("ProfilePage: CV", () => {
  it("uploads a first CV, refusing files that are too big", async () => {
    const { user } = await openProfile("marko@jobseeker.example");
    const cv = section("CV");
    await user.upload(within(cv).getByLabelText("Choose a PDF file"), hugeFile(6));
    expect(within(cv).getByText(/It can be at most 5 MB/)).toBeInTheDocument();
    await user.upload(within(cv).getByLabelText("Choose a PDF file"), pdfFile("marko.pdf"));
    expect(await within(cv).findByText("marko.pdf")).toBeInTheDocument();
    expect(within(cv).getByText(/uploaded on/)).toBeInTheDocument();
  });

  it("downloads and deletes the CV", async () => {
    const saved = vi.spyOn(download, "saveBlob").mockImplementation(() => {});
    const { user } = await openProfile();
    const cv = section("CV");
    await user.click(within(cv).getByRole("button", { name: "Download" }));
    await waitFor(() => expect(saved).toHaveBeenCalledWith(expect.any(Blob), expect.stringMatching(/\.pdf$/)));

    await user.click(within(cv).getByRole("button", { name: "Delete my CV" }));
    const question = await screen.findByRole("alertdialog", { name: "Delete your CV?" });
    await user.click(within(question).getByRole("button", { name: "Yes, delete it" }));
    expect(await screen.findByText("Your CV is deleted.")).toBeInTheDocument();
    expect(await within(cv).findByLabelText("Choose a PDF file")).toBeInTheDocument();
  });
});

describe("profileSteps", () => {
  it("lists what's missing, the CV first", async () => {
    await logInAs("marko@jobseeker.example");
    const steps = profileSteps(await api.myProfile());
    expect(steps.filter((step) => !step.done).map((step) => step.key)).toEqual(["cv", "public"]);
    expect(steps[0]).toMatchObject({ label: "Upload your CV", href: "/me/profile#cv" });
  });
});
