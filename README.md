# Job Board frontend

A trial frontend for the [Job Board backend](https://github.com/jurcekk/job-board-backend): search jobs across the
European Union with the salary always shown, apply in three steps, and let companies find people without seeing their
names until they apply.

Built with Next.js 16, TypeScript, Tailwind CSS 4, shadcn/ui, Zustand, TanStack Query and Motion.

## Run it

You need Node 24.

```bash
npm install
npm run dev        # http://localhost:5173, talks to the backend at http://localhost:8080
npm run dev:demo   # the same site with built-in sample data, no backend needed
```

The site must run on port 5173: the backend only accepts requests from there, and the links in its emails point there.

Sample logins (password `dev-password`): `anna@jobseeker.example` (job seeker), `hr@northwind.example` (company).

## Tests

```bash
npm run lint && npm run typecheck
npm test               # unit and component tests (npm run test:coverage for coverage)
npm run test:e2e       # end-to-end on phone, tablet and desktop, in demo mode
npm run test:contract  # compares the running backend's answers with the app's schemas (read-only)
```
