import { ClipboardList, Inbox, UserSearch } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const POINTS = [
  { icon: ClipboardList, title: "Post a job in four steps", text: "Save a draft, come back later, publish when it's ready." },
  { icon: Inbox, title: "Keep applicants in one place", text: "Read letters and CVs, then accept or turn down with one press." },
  { icon: UserSearch, title: "Invite people who fit", text: "Search profiles by skill and place, and ask up to 20 people a day to apply." },
];

export function ForCompanies() {
  return (
    <section id="for-companies" aria-labelledby="companies" className="page-x mt-16 lg:mt-24">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="companies" className="text-3xl font-bold">
            Looking for someone to hire?
          </h2>
          <p className="mt-3 max-w-xl text-lg text-muted-foreground">
            Say what the job pays and people know right away whether it suits them.
          </p>
        </div>
        <Button variant="marigold" size="lg" asChild>
          <Link href="/register?type=company">Post a job</Link>
        </Button>
      </div>
      <ul className="mt-9 grid gap-8 md:grid-cols-3">
        {POINTS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="border-t-4 border-marigold pt-5">
            <Icon className="size-8 text-primary" aria-hidden="true" />
            <h3 className="mt-3 text-xl font-bold">{title}</h3>
            <p className="mt-1 text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
