import type { MetadataRoute } from "next";
import { IS_DEMO, SITE_URL } from "@/lib/config";

/** Search engines may read the public pages; the pages behind a login are of no use to them. */
export default function robots(): MetadataRoute.Robots {
  if (IS_DEMO) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/me",
        "/hiring",
        "/settings",
        "/jobs/*/apply",
        "/login",
        "/register",
        "/check-email",
        "/forgot-password",
        "/reset-password",
        "/verify-email",
        "/api/v1/auth/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
