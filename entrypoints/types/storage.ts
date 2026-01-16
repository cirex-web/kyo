import z from "zod";

export const AssignmentSchema = z.object({
  submitted: z.boolean(),
  name: z.string(),
  id: z.string(),
  url: z.string(),
  /** will never be NaN thanks to Zod */
  due: z.number().nullable(),
  courseId: z.string(),
});

/** Mapping from course id to info */
export const CourseSchema = z.record(
  z.string(),
  z.object({
    tracked: z.boolean(),
    name: z.string(),
  })
);
export type Assignment = z.infer<typeof AssignmentSchema>;
export type CoursesMap = z.infer<typeof CourseSchema>;

// sync/synchronous storage (replaces value with default value using on failed validation)
export const StorageSchema = z.object({
  version: z.literal("1").catch("1"),
  sources: z
    .array(
      z.discriminatedUnion("source", [
        z.object({ source: z.literal("gradescope"), id: z.string() }),
        z.object({ source: z.literal("dev"), id: z.string() }),
        z.object({
          source: z.literal("canvas"),
          baseUrl: z.string(),
          id: z.string(),
        }),
      ])
    )
    .catch([]),

  data: z
    .record(
      z.string(),
      z.object({
        assignments: z.array(AssignmentSchema),
        courses: CourseSchema,
      })
    )
    .catch({}),

  scrapeStatus: z
    .record(
      z.string(),
      z.object({
        status: z.enum(["scraping", "failed", "success"]),
        lastScraped: z.number().nullable(),
        lastSuccess: z.number().nullable(),
        pid: z.number(),
      })
    )
    .catch({}),
  /** should only be readable and writeable by the frontend */
  frontendData: z
    .object({
      hideCompleted: z.boolean(),
      /** keyed by sourceId/courseId/assignmentId */
      assignmentsSeen: z.record(
        z.string(),
        z.object({
          hash: z.string(),
        })
      ),
      /** keyed by sourceId/courseId/assignmentId - user's desired completion state override (if it exists, the override is active) */
      completionOverride: z.record(z.string(), z.boolean()).default({}),
      devModeEnabled: z.boolean().default(false),
    })
    .catch({
      hideCompleted: false,
      assignmentsSeen: {},
      completionOverride: {},
      devModeEnabled: false,
    }),
});
export type StorageSchema = z.infer<typeof StorageSchema>;
