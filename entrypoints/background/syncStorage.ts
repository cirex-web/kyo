import z from "zod";
import { browser } from "wxt/browser";
export const AssignmentSchema = z.object({
  submitted: z.boolean(),
  name: z.string(),
  id: z.string(),
  url: z.string(),
  due: z.number().nullable(),
  courseId: z
    .number()
    .transform((x) => x.toString())
    .or(z.string()),
  // courseName:z.string()
});

/** Mapping from course id to info */
export const CourseSchema = z.partialRecord(
  z.string(),
  z.object({
    tracked: z.boolean(),
    name: z.string(),
  })
);
export type Assignment = z.infer<typeof AssignmentSchema>;
export type CoursesMap = z.infer<typeof CourseSchema>;

// sync/synchronous storage
const StorageSchema = z.object({
  version: z.literal("1").default("1"),
  sources: z
    .array(
      z.discriminatedUnion("source", [
        z.object({ source: z.literal("gradescope"), id: z.string() }),
        z.object({
          source: z.literal("canvas"),
          baseUrl: z.string(),
          id: z.string(),
        }),
      ])
    )
    .default([]),

  data: z
    .partialRecord(
      z.string(),
      z.object({
        assignments: z.array(AssignmentSchema),
        courses: CourseSchema,
      })
    )
    .default({}),

  scrapeStatus: z
    .partialRecord(
      z.string(),
      z.object({
        status: z.enum(["scraping", "failed", "success"]),
        lastScraped: z.number().nullable(),
        lastSuccess: z.number().nullable(),
        pid: z.number(),
      })
    )
    .default({}),
});
type StorageState = z.infer<typeof StorageSchema>;
let state: StorageState;

export async function setUpInMemoryStorage() {
  const data = await browser.storage.local.get();
  state = StorageSchema.parse(data);
}
export function setData<K extends keyof StorageState>(
  key: K,
  val: StorageState[K] | ((oldData: StorageState[K]) => StorageState[K])
) {
  if (state === undefined) throw new Error("not ready yet!");
  if (typeof val === "function") {
    state[key] = val(state[key]);
  } else {
    state[key] = val;
  }
  browser.storage.local.set(state);
}
export function getData<K extends keyof StorageState>(key: K) {
  if (state === undefined) throw new Error("not ready yet!");

  return state[key];
}

// right add a getKeyFromStorage and a setKeyIntoStorage, (single key for now ig.), remebering to await busy
// probably can keep it typesafe if we define the entire structure of storage. lmao !!

// can we keep this typesafe? (maybe... (honestly yea probablt))
//
