import { cache } from "react";
import { api, type CompanySearch } from "@/lib/api/endpoints";
import { hasStatus } from "@/lib/api/errors";
import { IS_DEMO } from "@/lib/config";

/** What the server learned: the data, that there is none (404), or nothing (backend away, or demo mode). */
export type Loaded<T> = { status: "found"; data: T } | { status: "missing" } | { status: "unknown" };

/** A page waits this long for the backend at most; after that the browser loads the data itself. */
const PATIENCE_MS = 4000;

/**
 * Public data, read on the server, so a page arrives with its content in it: search engines read it, and
 * people see it before any JavaScript runs. Nobody is logged in here (the login cookies only go to /api), so
 * a page that needs the login, like a company's preview of its own draft, is left to the browser ("missing").
 *
 * In demo mode the data lives in the visitor's browser, so the server has none to give.
 */
async function load<T>(read: (signal: AbortSignal) => Promise<T>): Promise<Loaded<T>> {
  if (IS_DEMO) return { status: "unknown" };
  try {
    return { status: "found", data: await read(AbortSignal.timeout(PATIENCE_MS)) };
  } catch (error) {
    return hasStatus(error, 404) ? { status: "missing" } : { status: "unknown" };
  }
}

const validId = (id: number) => Number.isInteger(id) && id > 0;

// cache(): the page and its metadata both ask, the backend is asked once per request.
export const loadJob = cache(async (id: number) =>
  validId(id) ? load((signal) => api.job(id, signal)) : ({ status: "missing" } as const),
);
export const loadCompany = cache(async (id: number) =>
  validId(id) ? load((signal) => api.company(id, signal)) : ({ status: "missing" } as const),
);
export const loadCompanyJobs = cache(async (id: number) =>
  validId(id) ? load((signal) => api.companyJobs(id, signal)) : ({ status: "missing" } as const),
);
export const loadHiringCompanies = (search: CompanySearch) => load((signal) => api.hiringCompanies(search, signal));
