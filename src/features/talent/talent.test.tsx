import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { readTalentSearch, talentHref } from "@/features/talent/search-params";
import { SentInvitationsPage } from "@/features/talent/sent-invitations-page";
import { TalentPage } from "@/features/talent/talent-page";
import { TalentSearchPage } from "@/features/talent/talent-search-page";
import { api } from "@/lib/api/endpoints";
import { demoJob, demoPublicId } from "@/test/demo-data";
import { at, navigation } from "@/test/navigation";
import { logInAs, renderWithApp } from "@/test/render";

describe("people search in the address", () => {
  it("reads only what makes sense, and writes short links", () => {
    expect(readTalentSearch(new URLSearchParams("q=+nurse+&skills=Java&skills=java&skills=&country=XX&page=3"))).toEqual({
      q: "nurse",
      skills: ["Java", "java"],
      page: 2,
    });
    expect(readTalentSearch(new URLSearchParams("page=-1"))).toEqual({ page: 0 });
    expect(talentHref({ q: "nurse", skills: ["First Aid", "Teaching"], country: "DE", city: "Leipzig", page: 1 })).toBe(
      "/hiring/talent?q=nurse&skills=First+Aid&skills=Teaching&country=DE&city=Leipzig&page=2",
    );
    expect(talentHref({ page: 0 })).toBe("/hiring/talent");
  });
});

describe("TalentSearchPage", () => {
  it("lists people who can be found, never hidden ones, without names", async () => {
    await logInAs("company");
    at("/hiring/talent");
    renderWithApp(<TalentSearchPage />);
    expect(await screen.findByRole("heading", { name: /^\d+ people$/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Backend developer" })).toHaveAttribute("href", `/hiring/talent/${demoPublicId("Anna")}`);
    // Marko's profile is hidden.
    expect(screen.queryByRole("link", { name: "Data analyst" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Anna|Novak/)).not.toBeInTheDocument();
  });

  it("searches by skill, marking the skills searched for", async () => {
    await logInAs("company");
    at("/hiring/talent?skills=spring boot");
    renderWithApp(<TalentSearchPage />);
    expect(await screen.findByRole("heading", { name: "1 person" })).toBeInTheDocument();
    const card = screen.getByRole("article", { name: "Backend developer" });
    expect(within(card).getAllByRole("listitem")[0]).toHaveTextContent("Spring Boot (you searched for this)");
  });

  it("puts a new search into the address, and explains an empty result", async () => {
    await logInAs("company");
    at("/hiring/talent?q=astronaut");
    const { user } = renderWithApp(<TalentSearchPage />);
    expect(await screen.findByRole("heading", { name: "Nobody matches all of this" })).toBeInTheDocument();
    const box = screen.getByLabelText("What they do");
    expect(box).toHaveValue("astronaut");
    await user.clear(box);
    await user.type(box, "nurse");
    await user.selectOptions(screen.getByLabelText("Country"), "Germany");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(navigation.push).toHaveBeenCalledWith("/hiring/talent?q=nurse&country=DE");
  });
});

describe("TalentPage", () => {
  it("shows the anonymous profile and earlier invitations, and invites to another job", async () => {
    await logInAs("company");
    const { user } = renderWithApp(<TalentPage publicId={demoPublicId("Anna")} />);
    expect(await screen.findByRole("heading", { level: 1, name: "Backend developer" })).toBeInTheDocument();
    expect(screen.getByText("Studio Breg")).toBeInTheDocument();
    expect(screen.queryByText(/Anna|Novak|anna@/)).not.toBeInTheDocument();

    const invite = screen.getByRole("complementary", { name: "Invite to apply" });
    const earlier = () => within(invite).getAllByRole("listitem").map((item) => item.textContent);
    await waitFor(() => expect(earlier()).toEqual([expect.stringMatching(/^Java Backend Developer: waiting for an answer/)]));
    const select = within(invite).getByLabelText("Which job");
    // Job 42 already has an invitation, so it isn't offered again.
    expect(within(select).queryByRole("option", { name: "Java Backend Developer" })).toBeInTheDocument();
    expect((within(select).getAllByRole("option") as HTMLOptionElement[]).map((option) => option.value)).not.toContain(String(demoJob("Java Backend Developer").id));

    await user.click(within(invite).getByRole("button", { name: "Send the invitation" }));
    expect(await within(invite).findByText("Choose a job.")).toBeInTheDocument();
    await user.selectOptions(select, String(demoJob("Engineering Team Lead").id));
    await user.type(within(invite).getByLabelText(/A personal message/), "You'd be great on our team.");
    await user.click(within(invite).getByRole("button", { name: "Send the invitation" }));
    expect(await screen.findByText("The invitation is sent.")).toBeInTheDocument();
    await waitFor(() => expect(earlier()).toContainEqual(expect.stringMatching(/^Engineering Team Lead: waiting for an answer/)));
    expect((await api.sentInvitations())[0]).toMatchObject({ jobTitle: "Engineering Team Lead", message: "You'd be great on our team." });
  });

  it("explains a profile that can't be seen", async () => {
    await logInAs("company");
    renderWithApp(<TalentPage publicId={demoPublicId("Marko")} />);
    expect(await screen.findByText("This profile can't be seen any more")).toBeInTheDocument();
  });
});

describe("SentInvitationsPage", () => {
  it("lists invitations with their answers and leads to the application when there is one", async () => {
    await logInAs("company");
    const { user } = renderWithApp(<SentInvitationsPage />);
    await screen.findByRole("heading", { name: "Invitations you sent" });
    const applied = await screen.findByRole("article", { name: "UX/UI Designer" });
    expect(within(applied).getByText("Applied")).toBeInTheDocument();
    expect(within(applied).getByRole("link", { name: "See their application" }).getAttribute("href")).toMatch(/^\/hiring\/applications\/\d+$/);
    const waiting = screen.getByRole("article", { name: "Java Backend Developer" });
    expect(within(waiting).getByText("Waiting for an answer")).toBeInTheDocument();
    expect(within(waiting).getByRole("link", { name: /See the profile/ })).toHaveAttribute("href", `/hiring/talent/${demoPublicId("Anna")}`);

    await user.click(screen.getByRole("radio", { name: /^Declined/ }));
    await waitFor(() => expect(screen.queryByRole("article", { name: "UX/UI Designer" })).not.toBeInTheDocument());
    expect(screen.getByRole("article", { name: "Engineering Team Lead" })).toBeInTheDocument();
  });

  it("shows how to start when nothing was sent", async () => {
    await logInAs("careers@lumiere.example");
    renderWithApp(<SentInvitationsPage />);
    expect(await screen.findByRole("heading", { name: "No invitations yet" })).toBeInTheDocument();
  });
});
