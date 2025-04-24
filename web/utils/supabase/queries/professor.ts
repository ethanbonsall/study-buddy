import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

export async function createProfessor({
  first_name,
  last_name,
  department,
  score,
  school_id,
}: {
  first_name: string;
  last_name: string;
  department: string;
  score: number;
  school_id: string;
}) {
  const supabase = createSupabaseComponentClient();

  const { data, error } = await supabase
    .from("professor")
    .insert([{ first_name, last_name, department, score, school_id }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function searchProfessors(query: string) {
  const supabase = createSupabaseComponentClient();
  const { data, error } = await supabase
    .from("professor")
    .select()
    .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%`);

  if (error) throw error;
  return data;
}
