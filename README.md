# Job Board frontend

A trial frontend for the [Job Board backend](https://github.com/jurcekk/job-board-backend): search jobs across the
European Union with the pay always shown, apply in three steps, and let companies find people without seeing their
names until they apply.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Zustand, TanStack Query and Motion.

This is a trial design: every feature of the backend can be clicked through, but it isn't production-ready
(see [Not in the trial](#not-in-the-trial)).

## Run it

You need Node 24.

```bash
npm install
npm run dev        # http://localhost:5173, talks to the backend at http://localhost:8080
npm run dev:demo   # the same site with built-in sample data, no backend needed
```

The site must run on port 5173: the backend only accepts requests from there, and the links in its emails point there.
Emails (account confirmation, password reset, invitations) can be read in Mailpit at http://localhost:8025.

Sample logins (password `dev-password`): `anna@jobseeker.example` (job seeker), `hr@northwind.example` (company).
In demo mode the login page also has one-tap "As a job seeker" and "As a company" buttons.

### Demo mode

`npm run dev:demo` swaps the network for an in-browser copy of the API (`src/lib/demo`), with the backend's rules and
error messages and a set of sample jobs, companies and people. Everything you do is kept in this browser only, so
several accounts can be tried one after another; the banner's "Start over" brings the sample data back. Emails are
not sent: pages that would say "check your email" offer the email's link instead.

## What's in it

| Who | Pages |
|---|---|
| Everyone | Home · job search with every filter, sort and paging (`/jobs`) · a job · a company · 404 and error pages |
| Accounts | Log in · sign up as a job seeker or a company · confirm email · forgotten and new password · settings (password, colors, delete the account) |
| Job seekers (`/me`) | Next steps · profile (details, skills, experience, education, CV, who can find it) · applying · applications (withdraw, apply again) · saved jobs · invitations |
| Companies (`/hiring`) | Overview · company profile and logo · jobs (draft, publish, close, open again, delete) · a four-step job form · who applied · an application and the answer · finding people · invitations sent |

## Made to be easy at any age

- Text starts at 18px, in Atkinson Hyperlegible, a typeface made for people with low vision. Buttons and fields are at
  least 48px high.
- Icons always come with words. Plain words for everything: "Work from home", not `REMOTE`; "Seen by the company",
  not `REVIEWED`.
- A status is never shown by color alone. Every error says how to fix it.
- Anything that can't be undone asks first, in words ("Yes, delete it" / "No, keep it").
- Long forms are split into short steps: applying has 3, posting a job has 4. What's typed is kept if the page is
  reloaded.
- On phones there is a labelled bar at the bottom and full-screen filters. Pages work from 320px wide up and never
  scroll sideways.
- Light and dark colors, or the device's choice. Animations are short and gentle, and stop when the device asks for
  less motion.
- Keyboard and screen readers: skip link, landmarks, headings in order, focus moved to what changed, and live
  regions for results and saves.

## How it's built

```
src/app/                  routes (thin files); layouts hold the navigation and who may open a page
src/features/<area>/      the pages and their queries: jobs, auth, profile, apply, applications, company, talent, …
src/components/ui/        shadcn/ui components
src/components/shared/    EmptyState, Notice, Field, SkillInput, FileDrop, Steps, ConfirmButton, …
src/lib/api/              one fetch function, the endpoints, and Zod schemas mirroring the backend's records
src/lib/demo/             the in-browser API used by demo mode and by the tests
src/stores/               Zustand: the login, unapplied filters, job form drafts, recent searches, where you came from
e2e/                      Playwright
```

- **Zustand** keeps what belongs to this browser: the login token, the filters picked but not applied yet on a phone,
  job form drafts per account, recent searches. **TanStack Query** keeps what comes from the API.
- **Search filters live in the address**, so Back, reload and sharing a link all work.
- **Login lasts an hour** (the backend has no refresh token). An expired token is dropped before it's sent, and the
  visitor is asked to log in again and brought back to the same page.
- **Opening an application tells the applicant it was seen**, so applications are never loaded ahead of time: only
  when the company opens one.
- **Errors** arrive as problem details; their field errors are shown next to the right field.
- **Job descriptions** are Markdown written by others: shown without raw HTML, so they can't run scripts.

## Tests

```bash
npm run lint && npm run typecheck
npm test               # unit and component tests (npm run test:coverage for coverage, at least 80% enforced)
npm run test:e2e       # end-to-end on phone, tablet and desktop, against a demo build
npm run test:contract  # compares the running backend's answers with the app's schemas (changes no data)
```

- **Unit and component tests** (Vitest and Testing Library, about 260): every page in its loading, empty, error and
  filled state, every form's checks, the stores, the API client, and the demo API's rules (one application per job,
  60 days at most for a job, 20 invitations a day, which status can change to which).
- **End-to-end** (Playwright, about 320 runs):
  - [`e2e/acceptance.spec.ts`](e2e/acceptance.spec.ts) follows the backend's 11-step acceptance scenario through the
    browser, on each device size.
  - A table of every route ([`e2e/routes.ts`](e2e/routes.ts)) checks each page for accessibility problems with axe
    (light and dark), sideways scrolling at 320, 390, 768 and 1280px, and reduced motion. A page missing from the
    table fails the run.
  - Stories for searching, accounts, the job seeker, the company and finding people.
- **Contract test**: logs in with the sample accounts and checks the real answers against the Zod schemas, so the
  demo can't drift away from the real API.

GitHub Actions runs lint, types, unit tests with coverage, the build and the end-to-end tests on every push.

## Not in the trial

- The login token is kept in `localStorage`. Before going live it should move to an httpOnly cookie, together with
  refresh tokens on the backend.
- The backend has no applicant counts per job: the trial counts them for the 5 newest open jobs only, and says so.
- There's no list of all companies in the backend, so company pages are reached through their jobs.
- Not done: job pages rendered on the server for search engines, other languages, notifications.
