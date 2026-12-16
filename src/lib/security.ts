/**
 * The Content-Security-Policy: the browser runs only scripts that this server sent with this page's nonce, a
 * random value that changes with every page. A script someone manages to inject (in a job description, say)
 * has no nonce and doesn't run. Next.js reads the nonce from this header and adds it to its own scripts.
 */
export function contentSecurityPolicy(nonce: string, development: boolean, https: boolean): string {
  return [
    "default-src 'self'",
    // strict-dynamic: scripts that a trusted script loads (the page's other chunks) are trusted too.
    // React needs eval only in development, for its error overlay.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    // Styles may be inline: React and Motion set style attributes, which a nonce can't cover. Styles can't run code.
    "style-src 'self' 'unsafe-inline'",
    // Logos come from our own /api; the demo keeps them as data: URLs; downloads use blob: URLs.
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}
