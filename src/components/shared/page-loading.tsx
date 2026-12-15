import { LoaderCircle } from "lucide-react";

/** For a whole page that is still loading. */
export function PageLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted-foreground">
      <LoaderCircle className="size-9 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}
