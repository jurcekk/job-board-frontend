/**
 * Stands in for demo mode in builds without it (see resolveAlias in next.config.ts), so none of the sample
 * data, logins or passwords end up in the site's files. Nothing calls these: every use sits behind IS_DEMO.
 */
function off(): never {
  throw new Error("Demo mode isn't part of this build.");
}

// In place of lib/demo/server.
export const demoFetch = off;
export const demoInbox = off;
export const resetDemo = off;

// In place of lib/demo/accounts.
export const DEMO_PASSWORD = "";
export const DEMO_SEEKER = "";
export const DEMO_COMPANY = "";
