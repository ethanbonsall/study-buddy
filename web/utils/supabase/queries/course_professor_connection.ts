import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

export async function createCourseConnection({
  professor_id,
  course_id,
}: {
  professor_id: string;
  course_id: string;
}) {
  const supabase = createSupabaseComponentClient();

  const { data, error } = await supabase
    .from("course_connection")
    .insert([{ professor_id, course_id }])
    .select()
    .single();

  if (error) throw error;
  return data;
}
