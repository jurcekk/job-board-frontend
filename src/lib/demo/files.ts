import { DemoProblem } from "@/lib/demo/http";
import type { DemoDb, FileRow } from "@/lib/demo/types";

interface FileKind {
  label: string;
  maxMegabytes: number;
  formats: string;
  /** Recognizes the format from the first bytes, as the backend does: names and types can lie. */
  detect: (head: Uint8Array) => string | null;
}

const startsWith = (head: Uint8Array, bytes: number[], offset = 0) =>
  bytes.every((byte, index) => head[offset + index] === byte);

export const CV: FileKind = {
  label: "CV",
  maxMegabytes: 5,
  formats: "PDF",
  detect: (head) => (startsWith(head, [0x25, 0x50, 0x44, 0x46, 0x2d]) ? "application/pdf" : null),
};

export const LOGO: FileKind = {
  label: "logo",
  maxMegabytes: 2,
  formats: "PNG, JPEG, WebP",
  detect: (head) => {
    if (startsWith(head, [0x89, 0x50, 0x4e, 0x47])) return "image/png";
    if (startsWith(head, [0xff, 0xd8, 0xff])) return "image/jpeg";
    if (startsWith(head, [0x52, 0x49, 0x46, 0x46]) && startsWith(head, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
    return null;
  },
};

/** localStorage holds about 5 MB in total, so larger uploads keep only their name and size. */
const MAX_KEPT_BYTES = 400_000;

export async function storeFile(
  db: DemoDb, ownerId: number, body: unknown, kind: FileKind, now: Date,
): Promise<FileRow> {
  const file = body instanceof FormData ? body.get("file") : null;
  if (!(file instanceof File)) throw new DemoProblem(400, "Required part 'file' is not present.");
  if (file.size === 0) throw new DemoProblem(400, "The file is empty.");
  if (file.size > kind.maxMegabytes * 1024 * 1024) {
    throw new DemoProblem(413, `The ${kind.label} can be at most ${kind.maxMegabytes} MB.`);
  }
  const dataUrl = await readDataUrl(file);
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(",") + 1)), (char) => char.charCodeAt(0));
  const contentType = kind.detect(bytes);
  if (!contentType) throw new DemoProblem(415, `The ${kind.label} must be a ${kind.formats} file.`);

  const row: FileRow = {
    id: db.nextId++,
    ownerId,
    filename: file.name,
    contentType,
    sizeBytes: file.size,
    uploadedAt: now.toISOString(),
    dataUrl: file.size <= MAX_KEPT_BYTES ? `data:${contentType};base64,${dataUrl.slice(dataUrl.indexOf(",") + 1)}` : null,
  };
  db.files.push(row);
  return row;
}

function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new DemoProblem(400, "The file couldn't be read."));
    reader.readAsDataURL(file);
  });
}

export function downloadResponse(file: FileRow): Response {
  const content = file.dataUrl
    ? Uint8Array.from(atob(file.dataUrl.slice(file.dataUrl.indexOf(",") + 1)), (char) => char.charCodeAt(0))
    : samplePdf(`Sample file: ${file.filename}`);
  return new Response(content, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
    },
  });
}

/** The smallest PDF that opens everywhere: one page with one line of text. */
function samplePdf(text: string): Uint8Array<ArrayBuffer> {
  const line = text.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/[()\\]/g, "");
  const stream = `BT /F1 20 Tf 60 760 Td (${line}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Uint8Array.from(pdf, (char) => char.charCodeAt(0));
}
