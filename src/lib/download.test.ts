import { describe, expect, it, vi } from "vitest";
import { saveBlob } from "@/lib/download";

describe("saveBlob", () => {
  it("starts a download with the file's name and frees the address afterwards", () => {
    vi.useFakeTimers();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    saveBlob(new Blob(["x"]), "cv.pdf");
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe("cv.pdf");
    expect(link.isConnected).toBe(false);
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalled();
    vi.useRealTimers();
  });
});
