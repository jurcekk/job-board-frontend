import { jsonLdText } from "@/lib/seo";

/**
 * Structured data for search engines. A data block, not a script: browsers never run it, so the
 * Content-Security-Policy doesn't need to allow it.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />;
}
