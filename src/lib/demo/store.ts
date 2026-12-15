import { daysBetween, today } from "@/lib/dates";
import { createSeed, DEMO_VERSION } from "@/lib/demo/seed";
import type { DemoDb } from "@/lib/demo/types";

export const DEMO_KEY = "jobboard-demo";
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
  localStorage.removeItem(DEMO_KEY);
}
