import type { NextConfig } from "next";

const DEMO = process.env.NEXT_PUBLIC_API_MODE === "demo";

/** Where the backend runs, as seen from this server. Rewrites are fixed at build time, so set it before building. */
const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:8080").replace(/\/$/, "");

// Demo mode keeps made-up data in the browser and offers one-tap sample logins: fine for trying the app and for the
// end-to-end tests, never for the real site. A production build refuses it unless the tests build their own copy.
if (process.env.NODE_ENV === "production" && DEMO && process.env.DEMO_BUILD_FOR_TESTS !== "1") {
  throw new Error("Demo mode is for development and the end-to-end tests only. Build without NEXT_PUBLIC_API_MODE=demo.");
}

/** Sent with every page. The Content-Security-Policy needs a new nonce for each page, so proxy.ts sets that one. */
const SECURITY_HEADERS = [
  // Browsers must not guess a file's type: an uploaded "PDF" is never run as a script.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites learn only that a visitor came from here, never from which page (job ids, searches).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site needs none of these; nothing injected into it can ask for them either.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // No other site may show this one in a frame (clickjacking). The CSP's frame-ancestors says it too.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // HTTPS only, for two years, once a browser has seen the site over HTTPS. Ignored over plain HTTP.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // The end-to-end tests build a demo-mode copy into its own folder, next to the normal one.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The Docker image runs the small self-contained server that this produces (see Dockerfile).
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  // Don't tell everyone which framework (and so which known weaknesses) to look for.
  poweredByHeader: false,
  // Its button would cover the bar at the bottom of phones. Errors still show up.
  devIndicators: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  async rewrites() {
    // The browser calls the API on this site's own address, so the login cookies stay first-party. In production
    // the reverse proxy sends /api to the backend before it gets here; this covers development and other hosts.
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
  turbopack: {
    // Without demo mode, its code is swapped for empty stand-ins: the sample data and logins stay out of the build.
    resolveAlias: DEMO
      ? {}
      : { "@/lib/demo/server": "./src/lib/demo/off.ts", "@/lib/demo/accounts": "./src/lib/demo/off.ts" },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
