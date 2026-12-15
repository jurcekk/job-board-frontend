import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import { DemoBanner } from "@/components/layout/demo-banner";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Providers } from "@/components/layout/providers";
import { cn } from "@/lib/utils";
import "./globals.css";

// Drawn by the Braille Institute so that similar letters (l, I, 1) are easy to tell apart.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--font-atkinson",
  adjustFontFallback: false, // Next.js doesn't know this font's measurements and would only log a warning
});
const bricolage = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-bricolage" });

export const metadata: Metadata = {
  title: { default: "Job Board: jobs in the EU, with the salary on every one", template: "%s | Job Board" },
  description: "Search open jobs across the European Union, see the salary up front, and apply in three short steps.",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script adds "dark" to <html> before React starts, which React would otherwise report.
    <html
      lang="en"
      className={cn(atkinson.variable, bricolage.variable)}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <Providers>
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
