import { problemSchema, type Problem } from "@/lib/api/schemas";

/** Status 0: the request never got an answer (no internet, backend not running). */
export const NO_ANSWER = 0;

const FALLBACKS: Record<number, string> = {
  [NO_ANSWER]: "We can't reach Job Board right now. Check your internet connection and try again.",
  401: "Please log in to continue.",
  403: "Your account can't do this.",
  404: "We couldn't find what you were looking for.",
  413: "This file is too large.",
  429: "That was a lot at once. Please try again later.",
};
const GENERAL = "Something went wrong on our side. Please try again in a moment.";

/** Every failed request becomes one of these. `message` can be shown to people as it is. */
export class ApiError extends Error {
  readonly status: number;
  /** Problems with single fields, e.g. {"salary.max": "must not be lower than the minimum"}. */
  readonly fields: Record<string, string>;

  constructor(status: number, message?: string, fields: Record<string, string> = {}) {
    super(message ?? FALLBACKS[status] ?? GENERAL);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }

  static async from(response: Response): Promise<ApiError> {
    const problem = await readProblem(response);
    const fields = Object.fromEntries((problem?.errors ?? []).map(({ field, message }) => [field, message]));
    // The backend's 401 and 5xx texts are written for developers ("send the token in the header ...").
    const readable = response.status < 500 && !(response.status === 401 && /token/i.test(problem?.detail ?? ""));
    return new ApiError(response.status, readable ? problem?.detail : undefined, fields);
  }
}

async function readProblem(response: Response): Promise<Problem | null> {
  try {
    return problemSchema.parse(await response.json());
  } catch {
    return null; // not JSON, e.g. an error page from a proxy
  }
}

/** The text to show for anything that was thrown. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : GENERAL;
}

export function hasStatus(error: unknown, status: number): error is ApiError {
  return error instanceof ApiError && error.status === status;
}
