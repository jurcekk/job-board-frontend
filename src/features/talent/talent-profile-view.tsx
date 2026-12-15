import { Briefcase, GraduationCap, MapPin } from "lucide-react";
import type { TalentProfile } from "@/lib/api/schemas";
import { formatPeriod } from "@/lib/dates";
import { formatPlace } from "@/lib/format";

/**
 * A job seeker's profile as companies see it: no name, email, phone or CV. Used for the talent pages and for
 * the "what companies see" preview on the job seeker's own profile.
 */
export function TalentProfileView({ profile, headingLevel = 2 }: { profile: Omit<TalentProfile, "publicId">; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const place = formatPlace(profile.city, profile.country);
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-2xl font-bold">{profile.headline ?? "Job seeker"}</p>
        {place && (
          <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="size-5" aria-hidden="true" />
            {place}
          </p>
        )}
      </div>
      {profile.bio && <p className="whitespace-pre-line">{profile.bio}</p>}
      <div>
        <Heading className="text-xl font-bold">Skills</Heading>
        {profile.skills.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {profile.skills.map((skill) => (
              <li key={skill} className="rounded-full bg-secondary px-3.5 py-1 font-medium text-secondary-foreground">
                {skill}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-muted-foreground">No skills listed.</p>
        )}
      </div>
      <History title="Work experience" Heading={Heading} icon={Briefcase} empty="No work experience listed.">
        {profile.experiences.map((row) => ({
          id: row.id,
          title: row.jobTitle,
          place: row.companyName,
          period: formatPeriod(row.startDate, row.endDate),
          text: row.description,
        }))}
      </History>
      <History title="Education" Heading={Heading} icon={GraduationCap} empty="No education listed.">
        {profile.educations.map((row) => ({
          id: row.id,
          title: [row.degree, row.fieldOfStudy].filter(Boolean).join(", ") || row.school,
          place: row.degree || row.fieldOfStudy ? row.school : null,
          period: formatPeriod(row.startDate, row.endDate),
          text: null,
        }))}
      </History>
    </div>
  );
}

interface HistoryRow {
  id: number;
  title: string;
  place: string | null;
  period: string;
  text: string | null;
}

function History({
  title,
  Heading,
  icon: Icon,
  empty,
  children,
}: {
  title: string;
  Heading: "h2" | "h3";
  icon: typeof Briefcase;
  empty: string;
  children: HistoryRow[];
}) {
  return (
    <div>
      <Heading className="text-xl font-bold">{title}</Heading>
      {children.length ? (
        <ul className="mt-3 grid gap-4">
          {children.map((row) => (
            <li key={row.id} className="flex gap-3">
              <Icon className="mt-1 size-6 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-bold">{row.title}</p>
                {row.place && <p>{row.place}</p>}
                <p className="text-sm text-muted-foreground">{row.period}</p>
                {row.text && <p className="mt-1 whitespace-pre-line">{row.text}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}
