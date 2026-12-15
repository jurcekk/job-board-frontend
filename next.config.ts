import type { NextConfig } from "next";

// Cache Components stays off: every bit of data is loaded in the browser (the login token lives there),
// so there is nothing for the server to cache.
const nextConfig: NextConfig = {
  // The end-to-end tests build a demo-mode copy into its own folder, next to the normal one.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Its button would cover the bar at the bottom of phones. Errors still show up.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
