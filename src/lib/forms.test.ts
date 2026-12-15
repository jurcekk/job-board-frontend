import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { showServerErrors } from "@/lib/forms";

describe("showServerErrors", () => {
  it("puts each problem next to its field, as a sentence, and focuses the first", () => {
    const setError = vi.fn();
    const error = new ApiError(400, "One or more fields are invalid.", { "salary.max": "must not be lower than the minimum", title: "Too long." });
    expect(showServerErrors(error, setError, ["title", "salary.max"])).toBeNull();
    expect(setError).toHaveBeenCalledWith("salary.max", { type: "server", message: "Must not be lower than the minimum." }, { shouldFocus: true });
    expect(setError).toHaveBeenCalledWith("title", { type: "server", message: "Too long." }, { shouldFocus: false });
  });

  it("returns the general message when a problem has no field in the form", () => {
    const setError = vi.fn();
    const error = new ApiError(400, "One or more fields are invalid.", { hidden: "is wrong" });
    expect(showServerErrors(error, setError, ["title"])).toBe("One or more fields are invalid.");
    expect(showServerErrors(new ApiError(409, "Already done."), setError, ["title"])).toBe("Already done.");
    expect(setError).not.toHaveBeenCalled();
  });
});
