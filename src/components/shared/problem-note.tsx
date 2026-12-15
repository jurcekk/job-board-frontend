import { CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

/** Something couldn't be loaded: what happened, and a way to try again. */
export function ProblemNote({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-4 rounded-2xl border bg-card p-8 text-center", className)}>
      <CloudOff className="size-9 text-muted-foreground" aria-hidden="true" />
      <p className="max-w-md">{errorMessage(error)}</p>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  );
}
