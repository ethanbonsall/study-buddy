import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

export async function createCourse({
  major,
  section,
  school_id,
}: {
  major: string;
  section: string;
  school_id: string;
}) {
  const supabase = createSupabaseComponentClient();

  const { data, error } = await supabase
    .from("course")
    .insert([{ major, section, school_id }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function searchCourses({
  schoolId,
  professorName,
  major,
  section,
}: {
  schoolId?: string;
  professorName?: string;
  major?: string;
  section?: string;
}) {
  const supabase = createSupabaseComponentClient();

  const query = supabase.from("course").select(
    `
        id,
        major,
        section,
        school (
          id,
          name
        ),
        professor_course_connection (
          professor:professor_id (
            first_name,
            last_name,
            id
          )
        )
      `
  );

  if (schoolId) query.eq("school_id", schoolId);
  if (major) query.ilike("major", `%${major}%`);
  if (section) query.ilike("section", `%${section}%`);

  const { data, error } = await query;

  if (error) throw error;

  const filtered = professorName
    ? data.filter((c) =>
        c.professor_course_connection?.some((p) =>
          `${p.professor?.[0]?.first_name ?? ""} ${
            p.professor?.[0]?.last_name ?? ""
          }`
            .toLowerCase()
            .includes(professorName.toLowerCase())
        )
      )
    : data;

  return filtered;
}
