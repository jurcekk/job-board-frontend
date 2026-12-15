import { loadDemo } from "@/lib/demo/store";

/** Finds a sample job by title (and by which one, when several share it), for tests that need its id. */
export function demoJob(title: string, nth = 0) {
  const job = loadDemo().jobs.filter((row) => row.title === title)[nth];
  if (!job) throw new Error(`No sample job called ${title}`);
  return job;
}

/** A sample job seeker's anonymous id, as companies see it. */
export function demoPublicId(firstName: string) {
  const user = loadDemo().users.find((row) => row.firstName === firstName);
  if (!user) throw new Error(`No sample person called ${firstName}`);
  return user.publicId;
}
