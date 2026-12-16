import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import { headers } from "next/headers";
import { DemoBanner } from "@/components/layout/demo-banner";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Providers } from "@/components/layout/providers";
import { IS_DEMO, SITE_URL } from "@/lib/config";
import { SITE_NAME } from "@/lib/seo";
import { cn } from "@/lib/utils";
import "./globals.css";

// Drawn by the Braille Institute so that similar letters (l, I, 1) are easy to tell apart.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--font-atkinson",
  adjustFontFallback: false, // Next.js doesn't know this font's measurements and would only log a warning
});
const bricolage = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-bricolage" });

const DESCRIPTION =
  "Search open jobs across the European Union, see the salary up front, and apply in three short steps.";

export const metadata: Metadata = {
  // Links in the metadata ("/jobs/5") become full addresses on this site, as search engines want them.
  metadataBase: new URL(SITE_URL),
  title: { default: "Job Board: jobs in the EU, with the salary on every one", template: `%s | ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, locale: "en_GB", type: "website" },
  // Demo mode is never the real site (and a production build refuses it); keep any copy out of search results.
  robots: IS_DEMO ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = {
  // Pinch-zoom stays on: people who need larger text rely on it.
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf9f3" },
    { media: "(prefers-color-scheme: dark)", color: "#141c18" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // This page's Content-Security-Policy nonce (src/proxy.ts). Reading the request also makes every page render
  // per request, which the nonce needs: a page built ahead of time can't know it.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    // The theme script adds "dark" to <html> before React starts, which React would otherwise report.
    <html
      lang="en"
      className={cn(atkinson.variable, bricolage.variable)}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <Providers nonce={nonce}>
          <a
            href="#content"
            className="sr-only z-50 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            Skip to content
          </a>
          <DemoBanner />
          <Header />
          <main id="content" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <Footer />
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
