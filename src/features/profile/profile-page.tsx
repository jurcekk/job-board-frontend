"use client";

import { Eye, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { ProblemNote } from "@/components/shared/problem-note";
import { SectionCard } from "@/components/shared/section-card";
import { SkillInput } from "@/components/shared/skill-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useDeleteCv, useMyProfile, useUpdateProfile, useUpdateSkills } from "@/features/me/queries";
import { AboutForm } from "@/features/profile/about-form";
import { CurrentCv, CvUpload } from "@/features/profile/cv";
import { EducationEditor, ExperienceEditor } from "@/features/profile/history-editor";
import { TalentProfileView } from "@/features/talent/talent-profile-view";
import { usePageTitle } from "@/hooks/use-page-title";
import { errorMessage } from "@/lib/api/errors";
import type { UserProfile } from "@/lib/api/schemas";
import { isCountryCode } from "@/lib/countries";

const PARTS = [
  { id: "about", label: "About you" },
  { id: "visibility", label: "Who can find you" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Work experience" },
  { id: "education", label: "Education" },
  { id: "cv", label: "CV" },
];

export function ProfilePage() {
  const profile = useMyProfile();
  usePageTitle("My profile");

  if (profile.error) return <div className="page-x py-10"><ProblemNote error={profile.error} onRetry={() => void profile.refetch()} /></div>;
  if (!profile.data) return <PageLoading label="Loading your profile" />;
  const data = profile.data;

  return (
    <div className="page-x py-8 lg:py-12">
      <PageHeader title="My profile" action={<CompanyView profile={data} />}>
        Everything is saved as soon as you press Save. Companies never see your name, email or phone until you apply to them.
      </PageHeader>
      <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Parts of your profile" className="hidden lg:block">
          <ul className="sticky top-24 grid gap-1">
            {PARTS.map(({ id, label }) => (
              <li key={id}>
                <a href={`#${id}`} className="flex min-h-11 items-center rounded-xl px-3 font-medium hover:bg-muted">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid min-w-0 gap-6">
          <SectionCard id="about" title="About you">
            <AboutForm profile={data} />
          </SectionCard>
          <Visibility profile={data} />
          <SectionCard id="skills" title="Skills" text="What you can do. Companies search for people by skills.">
            <Skills skills={data.skills} />
          </SectionCard>
          <SectionCard id="experience" title="Work experience">
            <ExperienceEditor rows={data.experiences} />
          </SectionCard>
          <SectionCard id="education" title="Education">
            <EducationEditor rows={data.educations} />
          </SectionCard>
          <CvSection profile={data} />
        </div>
      </div>
    </div>
  );
}

function Visibility({ profile }: { profile: UserProfile }) {
  const update = useUpdateProfile();
  const { cv: _cv, skills: _skills, experiences: _experiences, educations: _educations, id: _id, email: _email, ...details } = profile;
  return (
    <SectionCard id="visibility" title="Who can find you">
      <div className="flex items-start justify-between gap-4 rounded-2xl bg-background p-4">
        <div>
          <label htmlFor="profile-public" className="text-lg font-semibold">
            Companies can find my profile
          </label>
          <p id="profile-public-text" className="mt-1 text-muted-foreground">
            {profile.profilePublic
              ? "On. Companies see your headline, skills, experience, education and city, and can invite you to apply. Not your name, email, phone or CV."
              : "Off. Only companies you apply to see your profile."}
          </p>
        </div>
        <Switch
          id="profile-public"
          aria-describedby="profile-public-text"
          checked={profile.profilePublic}
          disabled={update.isPending}
          onCheckedChange={(checked) =>
            update.mutate(
              { ...details, country: isCountryCode(details.country) ? details.country : null, profilePublic: checked },
              {
                onSuccess: () => toast.success(checked ? "Companies can find your profile now." : "Companies can't find your profile any more."),
                onError: (error) => toast.error(errorMessage(error)),
              },
            )
          }
        />
      </div>
    </SectionCard>
  );
}

function Skills({ skills }: { skills: string[] }) {
  const update = useUpdateSkills();
  return (
    <div className="grid gap-2">
      <SkillInput
        value={skills}
        aria-describedby="skills-status"
        onChange={(next) =>
          update.mutate(next, {
            onError: (error) => toast.error(`Your skills weren't saved. ${errorMessage(error)}`),
          })
        }
      />
      <p id="skills-status" role="status" className="text-sm text-muted-foreground">
        {update.isPending ? "Saving…" : update.isSuccess ? "Saved." : "Each change is saved at once. Up to 30 skills."}
      </p>
    </div>
  );
}

function CvSection({ profile }: { profile: UserProfile }) {
  const remove = useDeleteCv();
  return (
    <SectionCard id="cv" title="CV" text="Sent with each application. Only companies you apply to can open it.">
      {profile.cv ? (
        <div className="grid gap-5">
          <CurrentCv cv={profile.cv} />
          <div className="flex flex-wrap gap-3">
            <ConfirmButton
              variant="ghost"
              title="Delete your CV?"
              description="You'll need to upload one again before you apply to a job."
              confirm="Yes, delete it"
              busyLabel="Deleting…"
              onConfirm={() =>
                remove.mutateAsync().then(
                  () => toast.success("Your CV is deleted."),
                  (error) => {
                    toast.error(errorMessage(error));
                    throw error;
                  },
                )
              }
            >
              <Trash2 aria-hidden="true" />
              Delete my CV
            </ConfirmButton>
          </div>
          <div>
            <h3 className="mb-3 text-lg font-bold">Upload a newer CV</h3>
            <CvUpload label="Choose a new PDF" />
          </div>
        </div>
      ) : (
        <CvUpload />
      )}
    </SectionCard>
  );
}

/** The profile exactly as companies see it. */
function CompanyView({ profile }: { profile: UserProfile }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Eye aria-hidden="true" />
          What companies see
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>What companies see</DialogTitle>
          <DialogDescription>
            {profile.profilePublic
              ? "Companies looking for people see this, without your name, email, phone or CV."
              : "Right now companies can't find your profile. If you turn it on, this is what they see."}
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-2xl border bg-background p-5">
          <TalentProfileView profile={profile} headingLevel={3} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
