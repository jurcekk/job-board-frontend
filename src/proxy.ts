import { NextResponse, type NextRequest } from "next/server";
import { SITE_URL } from "@/lib/config";
import { contentSecurityPolicy } from "@/lib/security";

/** Gives every page its own Content-Security-Policy nonce (see lib/security.ts). */
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development", SITE_URL.startsWith("https:"));

  // Next.js finds the nonce in the request's copy of the header while it renders the page.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: not the API (the backend answers it), built files, or the files search engines read.
      source: "/((?!api/|_next/static|_next/image|favicon.ico|icon|apple-icon|robots.txt|sitemap.xml).*)",
      // Link prefetches aren't pages the browser shows, so they need no policy of their own.
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
