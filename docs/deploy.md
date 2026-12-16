# Putting Job Board online

This guide puts the whole site on one server with Docker: the web app, the backend, the MySQL database and
[Caddy](https://caddyserver.com), which handles HTTPS and gets and renews the certificate on its own.

```
internet ──HTTPS──▶ caddy ─┬─ /api/* ──▶ backend ──▶ mysql
                           └─ the rest ─▶ frontend ──▶ backend
```

Only Caddy can be reached from outside. The browser sees one address for everything, so the login cookies
belong to the site itself.

## What you need

- **A Linux server** with [Docker Engine and the Compose plugin](https://docs.docker.com/engine/install/).
  At least 2 GB of memory and 20 GB of disk.
- **A domain**, such as `jobs.example.com`, whose DNS record (A, and AAAA for IPv6) points to the server.
- **Ports 80 and 443 open** in the firewall, and no others for the site. MySQL is never exposed.
- **An email account for sending** (SMTP) from an email delivery provider, with an address on your domain.
  Set up SPF, DKIM and DMARC for the domain as your provider explains, or the emails land in spam. People can't
  sign up without the confirmation email.
- **The details for the legal pages** (step 2), and a lawyer to read them.

## 1. Get the code

Put both repositories side by side:

```bash
mkdir jobboard && cd jobboard
git clone https://github.com/jurcekk/job-board-frontend.git
git clone https://github.com/jurcekk/job-board-backend.git
```

## 2. Fill in the legal pages

The privacy policy, terms and imprint (`/privacy`, `/terms`, `/imprint`) describe what the app really stores
and does. Only who runs the site is missing: open `src/lib/operator.ts` in the frontend and replace every value
that starts with `[fill in`. Set `logRetention` to 14 days (the Caddyfile deletes access logs after 14 days)
and `backupRetention` to how long you keep backups.

Until every value is filled in, the three pages say "This page isn't finished" and mark each gap in yellow.

**Have a lawyer read the three pages before you launch.** They are written from the code, but only a lawyer can
say what your country and your business need, for example in an imprint or about liability.

## 3. Configure

```bash
cd job-board-frontend/deploy
cp .env.example .env
chmod 600 .env    # it holds passwords
```

Fill in `.env`. Make the secrets with `openssl rand -base64 48` (JWT secret) and `openssl rand -base64 24`
(the two database passwords).

| Variable | Meaning |
|---|---|
| `SITE_DOMAIN` | the domain, without `https://` |
| `APP_JWT_SECRET` | signs the login tokens; at least 32 random characters |
| `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` | the database's passwords, different from each other |
| `MAIL_FROM` | the sender of the emails, e.g. `Job Board <no-reply@jobs.example.com>` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | your email provider's SMTP login (port 587 with STARTTLS) |
| `BACKEND_SOURCE` | where the backend's code is, from the `deploy` folder; the default fits step 1 |

`docker compose` refuses to start while one of them is missing, and says which.

## 4. Start

From `job-board-frontend/deploy`:

```bash
docker compose up -d --build
docker compose ps
```

The first build takes several minutes. When every container shows `healthy` (Caddy shows `Up`), open
`https://your-domain`. The first visit may take a few seconds longer while Caddy gets the certificate.

The database starts empty: there is no sample data in production. Companies and job seekers sign up themselves.

## 5. Check before you tell anyone

- [ ] `https://your-domain` opens, and `http://your-domain` sends you on to it.
- [ ] Sign up as a job seeker with your own email. The confirmation email arrives, and not in spam. Its link
      opens your site.
- [ ] Log in, log out, and use "Forgot your password?" once.
- [ ] Sign up as a company, fill in the profile, publish a job, and see it in the search, on `/companies` and in
      `https://your-domain/sitemap.xml`.
- [ ] Apply to that job as the job seeker, and see the application as the company.
- [ ] The legal pages no longer say "This page isn't finished", and a lawyer has read them.
- [ ] A backup is made and you have restored one, see below.
- [ ] Optional: add the site to [Google Search Console](https://search.google.com/search-console) and submit
      the sitemap, and check a job with the [Rich Results Test](https://search.google.com/test/rich-results), so
      jobs show up in Google's job search.

## Backups

Two things hold all the data: the database and the uploaded CVs and logos (the `uploads` volume). Certificates
can always be fetched again. From `job-board-frontend/deploy`:

```bash
# The database
# (--no-tablespaces: the app's database user may not read those, and the site doesn't use them)
docker compose exec -T mysql sh -c 'exec mysqldump --single-transaction --no-tablespaces -ujobboard -p"$MYSQL_PASSWORD" jobboard' \
  | gzip > jobboard-db-$(date +%F).sql.gz

# The uploaded files
docker run --rm -v jobboard_uploads:/data:ro -v "$PWD":/backup alpine \
  tar czf /backup/jobboard-uploads-$(date +%F).tar.gz -C /data .
```

Run both every day (with cron, for example), copy the files to another place than this server, and delete them
after the time the privacy page states. Backups hold personal data: keep them as safe as the server.

To restore, stop the apps, load both, and start again:

```bash
docker compose stop frontend backend
gunzip -c jobboard-db-DATE.sql.gz | docker compose exec -T mysql sh -c 'exec mysql -ujobboard -p"$MYSQL_PASSWORD" jobboard'
docker run --rm -v jobboard_uploads:/data -v "$PWD":/backup alpine sh -c 'cd /data && tar xzf /backup/jobboard-uploads-DATE.tar.gz'
docker compose start backend frontend
```

## Updates

Make a backup, then, in both repositories, `git pull`, and from `job-board-frontend/deploy`:

```bash
docker compose up -d --build
```

The backend changes the database itself when it starts (Flyway migrations), so there is nothing else to run.
Once a month, also bring the base images and their security fixes up to date:

```bash
docker compose pull && docker compose build --pull && docker compose up -d
```

## Logs

```bash
docker compose logs -f backend    # or frontend, caddy, mysql
```

Each container keeps at most 50 MB of logs. Caddy's access logs, with each visitor's IP address, are in the
`caddy-data` volume under `access-logs/` and are deleted after 14 days.

## Good to know

- **Secrets** live only in `deploy/.env`. Changing `APP_JWT_SECRET` later is harmless: the web app quietly
  renews everyone's login.
- **Swagger UI and the actuator** are off or unreachable in production. Set `SPRINGDOC_SWAGGER_UI_ENABLED=true`
  and `SPRINGDOC_API_DOCS_ENABLED=true` on the backend only if you mean to publish the API's documentation.
- **Memory:** the backend may use up to 1 GB (`mem_limit` in `compose.yaml`). Raise it on a bigger server.
- **Demo mode** can't be built for production: `next build` refuses `NEXT_PUBLIC_API_MODE=demo`.

## Another setup

The pieces also run without this kit, for example on a hosting platform. What matters:

- **One address for both.** A reverse proxy sends `/api/*` to the backend and everything else to the web app,
  over HTTPS, passing `X-Forwarded-For` and `X-Forwarded-Proto`. The backend trusts these headers from private
  network addresses only.
- **The web app** is built with `BUILD_STANDALONE=1 npm run build`, with `NEXT_PUBLIC_SITE_URL` (the site's
  address) and `BACKEND_URL` (the backend, as the web app's server reaches it) set at build time, and
  `BACKEND_URL` again when it runs. Start it with `node .next/standalone/server.js` after copying `.next/static`
  next to it (see the `Dockerfile`).
- **The backend** runs with `SPRING_PROFILES_ACTIVE=prod` and the settings in its README.
  `APP_FRONTEND_URL` must be the site's address exactly: email links point there, and the backend refuses
  requests that come from any other site.
