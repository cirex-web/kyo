import z from "zod";

export const MessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("refresh-source"), sourceId: z.string() }),
  z.object({ type: z.literal("delete-source"), sourceId: z.string() }),
  z.object({
    type: z.literal("add-source"),
    data: z.discriminatedUnion("type", [
      z.object({ type: z.literal("gradescope") }),
      z.object({ type: z.literal("dev") }),
      z.object({ type: z.literal("canvas"), url: z.string() }),
    ]),
  }),
  z.object({ type: z.literal("ping") }),
]);
export type Message = z.infer<typeof MessageSchema>;
