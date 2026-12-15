import Link from "next/link";

const LINKS = [
  { href: "/jobs", label: "Find jobs" },
  { href: "/register", label: "Sign up" },
  { href: "/register?type=company", label: "Post a job" },
  { href: "/login", label: "Log in" },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t bg-muted">
      <div className="page-x flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">Jobs in the 27 countries of the European Union.</p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6">
            {LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="flex min-h-11 items-center font-medium underline-offset-4 hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
