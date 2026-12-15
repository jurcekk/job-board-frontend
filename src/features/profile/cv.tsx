"use client";

import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { FileDrop } from "@/components/shared/file-drop";
import { Button } from "@/components/ui/button";
import { useUploadCv } from "@/features/me/queries";
import { api } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import type { FileInfo } from "@/lib/api/schemas";
import { formatDay, marketDay } from "@/lib/dates";
import { saveBlob } from "@/lib/download";
import { formatFileSize } from "@/lib/format";

export const CV_MAX_BYTES = 5 * 1024 * 1024;

/** The CV on file: its name, size and date, and a way to open it. */
export function CurrentCv({ cv }: { cv: FileInfo }) {
  async function download() {
    try {
      const { blob, filename } = await api.downloadMyCv();
      saveBlob(blob, filename);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border bg-background p-4">
      <FileText className="size-10 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-bold wrap-anywhere">{cv.filename}</p>
        <p className="text-sm text-muted-foreground">
          {formatFileSize(cv.sizeBytes)}, uploaded on {formatDay(marketDay(cv.uploadedAt))}
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={download}>
        <Download aria-hidden="true" />
        Download
      </Button>
    </div>
  );
}

/** Upload a CV (or a newer one). The backend checks the file again. */
export function CvUpload({ label = "Choose a PDF file", onDone }: { label?: string; onDone?: () => void }) {
  const upload = useUploadCv();
  return (
    <FileDrop
      accept=".pdf,application/pdf"
      extensions={["pdf"]}
      maxBytes={CV_MAX_BYTES}
      kind="PDF"
      label={label}
      busy={upload.isPending}
      error={upload.error ? errorMessage(upload.error) : null}
      onFile={(file) =>
        upload.mutate(file, {
          onSuccess: () => {
            toast.success("Your CV is uploaded.");
            onDone?.();
          },
        })
      }
    />
  );
}
