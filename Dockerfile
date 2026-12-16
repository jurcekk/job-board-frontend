# The web app as a container image. NEXT_PUBLIC_SITE_URL is built into the pages, so it is a build argument:
#   docker build --build-arg NEXT_PUBLIC_SITE_URL=https://jobs.example.com -t job-board-frontend .
# deploy/compose.yaml builds it for you.

FROM node:24-alpine AS deps
WORKDIR /app
# Dependencies first: this layer is reused as long as the lock file doesn't change.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The site's public address: links for search engines, the sitemap, shared links. Required.
ARG NEXT_PUBLIC_SITE_URL
# Where the backend runs, seen from this container. Fixed into the /api forwarding at build time; the server
# also reads BACKEND_URL when it runs (see deploy/compose.yaml).
ARG BACKEND_URL=http://backend:8080
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    BACKEND_URL=$BACKEND_URL \
    NEXT_PUBLIC_API_MODE=real \
    BUILD_STANDALONE=1 \
    NEXT_TELEMETRY_DISABLED=1
RUN case "$NEXT_PUBLIC_SITE_URL" in https://*|http://localhost*) ;; \
      *) echo "Set NEXT_PUBLIC_SITE_URL to the site's address, e.g. https://jobs.example.com" >&2; exit 1 ;; esac
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# Never run as root: a weakness in the app then can't take over the container.
RUN addgroup -S app && adduser -S -G app app
# Only what the server needs: the standalone build (with its own small node_modules) and the static files.
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/robots.txt || exit 1
CMD ["node", "server.js"]
