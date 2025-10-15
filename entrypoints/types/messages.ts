import z from "zod";

export const MessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("refresh-source"), sourceId: z.string() }),
  z.object({ type: z.literal("ping") }),
]);
export type Message = z.infer<typeof MessageSchema>;
