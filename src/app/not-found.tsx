import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="page-x flex flex-col items-center py-20 text-center">
      <div aria-hidden="true" className="baize relative w-64 rounded-2xl border-8 border-frame p-8 shadow-lg">
        <div className="relative -rotate-3 rounded-lg bg-paper py-7 font-heading text-4xl font-bold shadow-md">
          <span className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full bg-marigold shadow" />
          404
        </div>
      </div>
      <h1 className="mt-9 text-3xl font-bold">This page isn&apos;t here</h1>
      <p className="mt-3 max-w-md text-lg text-muted-foreground">
        The address may be mistyped, or the job may have been taken down.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/jobs">Find jobs</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Go to the home page</Link>
        </Button>
      </div>
    </div>
  );
}
