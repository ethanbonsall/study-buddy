import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

export async function createCourseConnection({
  server_id,
  course_id,
}: {
  server_id: string;
  course_id: string;
}) {
  const supabase = createSupabaseComponentClient();

  const { data, error } = await supabase
    .from("course_connection")
    .insert([{ server_id, course_id }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getCoursesForServer(serverId: string) {
  const supabase = createSupabaseComponentClient();

  const { data, error } = await supabase
    .from("course_connection")
    .select("course:course_id(id, major, section)")
    .eq("server_id", serverId);

  if (error) throw error;

  return data.map((entry) => entry.course);
}
