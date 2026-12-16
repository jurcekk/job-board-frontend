# Job Board · frontend

[![CI](https://github.com/jurcekk/job-board-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/jurcekk/job-board-frontend/actions/workflows/ci.yml)

A job board for the European Union where every job shows its pay. Job seekers search and apply in three steps.
Companies post jobs, review who applied, and find people who stay anonymous until they apply.

This is the web app for the [Job Board backend](https://github.com/jurcekk/job-board-backend) (Java, Spring Boot).

![The home page](docs/screenshots/home.png)

## Screenshots

| Find jobs | A job |
|---|---|
| ![Job search with filters](docs/screenshots/job-search.png) | ![A job page with the pay at the top](docs/screenshots/job.png) |
| **Job seeker: your applications** | **Company: overview** |
| ![A job seeker's applications and where each one is](docs/screenshots/seeker-applications.png) | ![A company's home page with its latest applications](docs/screenshots/company-home.png) |
| **Company: find people (names stay private)** | **Company: who applied** |
| ![Anonymous talent search](docs/screenshots/talent-search.png) | ![The people who applied to a job](docs/screenshots/company-applicants.png) |

<p align="center">
  <img src="docs/screenshots/phone-dark-search.png" width="260" alt="Job search on a phone, in dark colors">
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-dark-job.png" width="260" alt="A job on a phone, in dark colors">
  <br><em>On a phone, in dark colors</em>
</p>

## Features

- **Everyone:** search jobs with every filter, sorting and paging; job and company pages; the companies that are
  hiring
- **Job seekers:** a profile with skills, experience, education and a PDF CV; apply in 3 steps; follow and
  withdraw applications; saved jobs; invitations from companies
- **Companies:** a company profile and logo; post jobs in 4 steps (draft, publish, close); see how many people
  applied to each job; review applicants and answer them; find people anonymously and invite them to apply
- **Easy for everyone:** large, readable text; plain words; works on screens from 320px wide; light and dark colors;
  keyboard and screen reader support, checked against WCAG 2.2 AA
- **Found by search engines:** job and company pages are rendered on the server, with structured data for
  Google for Jobs, a sitemap and robots.txt
- **Safe:** the login lives in httpOnly cookies with quiet renewal and CSRF protection; a Content-Security-Policy
  with a fresh nonce on every page, and the usual security headers
- **Ready to run:** privacy policy, terms and imprint written from what the app stores; Docker images and a
  one-server setup with automatic HTTPS

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · TanStack Query · Zustand · Zod ·
Vitest · Playwright

## Run it

You need **Node 24**.

```bash
npm install
npm run dev:demo   # sample data built in, no backend needed
npm run dev        # uses the backend running on http://localhost:8080
```

Open http://localhost:5173 (it must be this port: the backend only accepts requests from it).

Sample logins, password `dev-password`:

| Email | Account |
|---|---|
| `anna@jobseeker.example` | job seeker |
| `hr@northwind.example` | company |

In demo mode everything is kept in your browser only, and the yellow banner's **Start over** brings the sample data
back. With the real backend, the emails it sends can be read in Mailpit at http://localhost:8025.

## Tests

```bash
npm run lint && npm run typecheck
npm test               # unit and component tests (Vitest)
npm run test:e2e       # end-to-end on phone, tablet and desktop (Playwright, demo mode)
npm run test:contract  # checks the running backend's answers against the app's schemas
```

GitHub Actions runs lint, types, unit tests, the build and the end-to-end tests on every push.

## Project layout

```
src/app/            pages (routes)
src/features/       each area's screens and API queries: jobs, auth, profile, apply, company, talent, …
src/components/     shared UI (shadcn/ui and our own)
src/lib/api/        the API client, Zod schemas that mirror the backend, and reading on the server
src/lib/seo.ts      titles, descriptions and structured data for search engines
src/lib/operator.ts who runs the site, for the legal pages
src/proxy.ts        the Content-Security-Policy, with a new nonce for every page
src/lib/demo/       the in-browser copy of the API used by demo mode and the tests
src/stores/         Zustand stores: the login, filters, job form drafts
e2e/                Playwright tests
deploy/             Docker Compose and Caddy, for one server (docs/deploy.md)
```

## Put it online

[docs/deploy.md](docs/deploy.md) takes you from an empty server to the running site: the frontend, the backend,
MySQL and Caddy (automatic HTTPS) with Docker Compose, then backups and updates. Before launch, fill in who runs
the site in `src/lib/operator.ts` and have a lawyer read the privacy policy, terms and imprint.

In production the browser calls the API on the site's own address (`/api`), which the reverse proxy sends to the
backend. In development, `next.config.ts` forwards it to `BACKEND_URL` (see `.env.example`).

Demo mode is for development and the tests only: a production build refuses it and contains none of its code.

## Not in 1.0

English only, and no notifications inside the app (people get emails).
