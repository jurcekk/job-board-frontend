import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Previous and Next, with where you are in words. Fewer, bigger targets than a row of page numbers. */
export function Pagination({ page, totalPages, hrefFor }: { page: number; totalPages: number; hrefFor: (page: number) => string }) {
  if (totalPages <= 1) return null;
  const first = page <= 0;
  const last = page >= totalPages - 1;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      {first ? (
        <span aria-hidden="true" className="w-28" />
      ) : (
        <Button variant="outline" asChild>
          <Link href={hrefFor(page - 1)}>
            <ChevronLeft aria-hidden="true" />
            Previous{" "}<span className="sr-only">page</span>
          </Link>
        </Button>
      )}
      <p className="text-center font-medium">
        Page {page + 1} of {totalPages}
      </p>
      {last ? (
        <span aria-hidden="true" className="w-28" />
      ) : (
        <Button variant="outline" asChild>
          <Link href={hrefFor(page + 1)}>
            Next{" "}<span className="sr-only">page</span>
            <ChevronRight aria-hidden="true" />
          </Link>
        </Button>
      )}
    </nav>
  );
}
