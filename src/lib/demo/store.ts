import { daysBetween, today } from "@/lib/dates";
import { createSeed, DEMO_VERSION } from "@/lib/demo/seed";
import type { DemoCookies, DemoDb } from "@/lib/demo/types";

export const DEMO_KEY = "jobboard-demo";
/** The demo's stand-in for the browser's cookie jar (see DemoCookies). */
export const DEMO_COOKIES_KEY = "jobboard-demo-cookies";
/** The sample jobs expire like real ones, so after two weeks we start over with fresh dates. */
const MAX_AGE_DAYS = 14;

/** Used when the browser refuses to store anything (private windows, storage full). */
let memory: DemoDb | null = null;

function isUsable(db: DemoDb): boolean {
  return db.version === DEMO_VERSION && daysBetween(db.seededOn, today()) <= MAX_AGE_DAYS;
}

/** Read on every request rather than kept, so two open tabs see each other's changes. */
export function loadDemo(): DemoDb {
  try {
    const saved = localStorage.getItem(DEMO_KEY);
    if (saved) {
      const db = JSON.parse(saved) as DemoDb;
      if (isUsable(db)) return db;
    }
  } catch {
    // Unreadable: fall through to fresh data.
  }
  return memory && isUsable(memory) ? memory : createSeed();
}

export function saveDemo(db: DemoDb): void {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(db));
    memory = null;
  } catch {
    memory = db;
  }
}

export function resetDemo(): void {
  memory = null;
  cookieMemory = NO_COOKIES;
  localStorage.removeItem(DEMO_KEY);
  localStorage.removeItem(DEMO_COOKIES_KEY);
}

const NO_COOKIES: DemoCookies = { access: null, refresh: null };
let cookieMemory: DemoCookies = NO_COOKIES;

export function loadCookies(): DemoCookies {
  try {
    const saved = localStorage.getItem(DEMO_COOKIES_KEY);
    return saved ? { ...NO_COOKIES, ...(JSON.parse(saved) as DemoCookies) } : cookieMemory;
  } catch {
    return cookieMemory;
  }
}

export function saveCookies(cookies: DemoCookies): void {
  cookieMemory = cookies;
  try {
    localStorage.setItem(DEMO_COOKIES_KEY, JSON.stringify(cookies));
  } catch {
    // Kept in memory instead.
  }
}
