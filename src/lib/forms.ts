import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError, errorMessage } from "@/lib/api/errors";

/**
 * Puts the backend's problems next to the fields they belong to. Returns the message to show above the form
 * when the error isn't about one of these fields, or null when every problem found its field.
 */
export function showServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (error instanceof ApiError && error.fields) {
    const known = Object.entries(error.fields).filter(([field]) => fields.includes(field as Path<T>));
    known.forEach(([field, message], index) =>
      setError(field as Path<T>, { type: "server", message: capitalize(message) }, { shouldFocus: index === 0 }),
    );
    if (known.length === Object.keys(error.fields).length && known.length > 0) return null;
  }
  return errorMessage(error);
}

function capitalize(message: string): string {
  const sentence = message.charAt(0).toUpperCase() + message.slice(1);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}
