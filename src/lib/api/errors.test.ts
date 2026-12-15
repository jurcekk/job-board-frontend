import { describe, expect, it } from "vitest";
import { ApiError, errorMessage, hasStatus, NO_ANSWER } from "@/lib/api/errors";

const problem = (status: number, body: unknown) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status });

describe("ApiError", () => {
  it("keeps the backend's own explanation and the problems per field", async () => {
    const error = await ApiError.from(
      problem(400, {
        title: "Invalid request", status: 400, detail: "One or more fields are invalid.",
        errors: [{ field: "salary.max", message: "must not be lower than the minimum" }],
      }),
    );
    expect(error.status).toBe(400);
    expect(error.message).toBe("One or more fields are invalid.");
    expect(error.fields).toEqual({ "salary.max": "must not be lower than the minimum" });
  });

  it("replaces texts meant for developers, and server errors, with plain words", async () => {
    const tokenText = await ApiError.from(
      problem(401, { status: 401, detail: "Log in first, then send the token in the header 'Authorization: Bearer <token>'." }),
    );
    expect(tokenText.message).toBe("Please log in to continue.");
    expect((await ApiError.from(problem(401, { status: 401, detail: "Wrong email or password." }))).message).toBe(
      "Wrong email or password.",
    );
    expect((await ApiError.from(problem(500, { status: 500, detail: "NullPointerException" }))).message).toBe(
      "Something went wrong on our side. Please try again in a moment.",
    );
    expect((await ApiError.from(problem(502, "<html>Bad gateway</html>"))).message).toMatch(/on our side/);
  });

  it("has a message for no answer at all", () => {
    expect(new ApiError(NO_ANSWER).message).toMatch(/can't reach Job Board/);
  });

  it("helps callers tell errors apart", () => {
    const conflict = new ApiError(409, "You've already applied to this job.");
    expect(hasStatus(conflict, 409)).toBe(true);
    expect(hasStatus(conflict, 404)).toBe(false);
    expect(hasStatus(new Error("x"), 409)).toBe(false);
    expect(errorMessage(conflict)).toBe("You've already applied to this job.");
    expect(errorMessage("boom")).toMatch(/on our side/);
  });
});
