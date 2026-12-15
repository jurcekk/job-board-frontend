/** Small real files for upload tests: the demo API checks the first bytes, like the backend. */
export const pdfFile = (name = "cv.pdf") => new File(["%PDF-1.4\n% test\n"], name, { type: "application/pdf" });
export const pngFile = (name = "logo.png") =>
  new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])], name, { type: "image/png" });
export const fakePdf = () => new File(["<html>not a pdf</html>"], "cv.pdf", { type: "application/pdf" });
export const hugeFile = (megabytes: number, name = "big.pdf") =>
  new File([new Uint8Array(megabytes * 1024 * 1024 + 1)], name, { type: "application/pdf" });
