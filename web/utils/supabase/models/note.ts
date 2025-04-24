import { z } from "zod";

export const Note = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string().optional(),
  owner: z.string().nullable().optional(),
});
