"use client";

import { useEffect } from "react";

/** For pages whose title depends on loaded data, like a job's name. */
export function usePageTitle(title: string | null | undefined) {
  useEffect(() => {
    if (title) document.title = `${title} | Job Board`;
  }, [title]);
}
