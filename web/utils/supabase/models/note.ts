import { z } from "zod";

export const Note = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string().optional(),
  course_id: z.string().nullable().optional(),
  owner: z.string().nullable().optional(),
});
