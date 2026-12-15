"use client";

import { useEffect, useState } from "react";

/** The value, once it has stopped changing for `delay` milliseconds: for searching while someone types. */
export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
