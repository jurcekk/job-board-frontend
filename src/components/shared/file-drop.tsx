"use client";

import { FileUp, LoaderCircle } from "lucide-react";
import { useId, useState, type DragEvent } from "react";
import { FieldError } from "@/components/shared/field";
import { formatFileSize } from "@/lib/format";
import { cn } from "@/lib/utils";

interface FileDropProps {
  /** For the browser's file picker, e.g. ".pdf,application/pdf". */
  accept: string;
  /** The extensions allowed, lower case, e.g. ["pdf"]. Checked here so people hear about a wrong file at once. */
  extensions: string[];
  maxBytes: number;
  /** "PDF" or "PNG, JPEG or WebP image": used in the words on screen. */
  kind: string;
  label: string;
  busy?: boolean;
  /** A problem from the server, shown the same way as one found here. */
  error?: string | null;
  onFile: (file: File) => void;
}

/** Choose a file with a big button, or drop it on the area. Size and type are checked before uploading. */
export function FileDrop({ accept, extensions, maxBytes, kind, label, busy = false, error, onFile }: FileDropProps) {
  const id = useId();
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const shown = problem ?? error;

  function take(file: File | undefined) {
    if (!file || busy) return;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!extensions.includes(extension)) setProblem(`This isn't a ${kind} file. Please choose a ${kind}.`);
    else if (file.size > maxBytes) setProblem(`This file is ${formatFileSize(file.size)}. It can be at most ${formatFileSize(maxBytes)}.`);
    else {
      setProblem(null);
      onFile(file);
    }
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files[0]);
  }

  return (
    <div className="grid gap-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
          over ? "border-primary bg-secondary" : "border-input",
          shown && "border-danger",
        )}
      >
        {busy ? (
          <LoaderCircle className="size-9 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          <FileUp className="size-9 text-primary" aria-hidden="true" />
        )}
        <label
          htmlFor={id}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-primary px-5 py-1.5 font-semibold text-primary-foreground has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/60"
        >
          {busy ? "Uploading…" : label}
          <input
            id={id}
            type="file"
            accept={accept}
            disabled={busy}
            className="sr-only"
            aria-describedby={`${id}-rules`}
            onChange={(event) => {
              take(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        <p id={`${id}-rules`} className="text-sm text-muted-foreground">
          {kind}, at most {formatFileSize(maxBytes)}. You can also drag the file here.
        </p>
      </div>
      {shown && <FieldError>{shown}</FieldError>}
    </div>
  );
}
