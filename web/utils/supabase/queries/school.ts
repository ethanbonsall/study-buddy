import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

export async function createSchool({ name }: { name: string }) {
  const supabase = createSupabaseComponentClient();
  const { data, error } = await supabase
    .from("school")
    .insert([{ name }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function searchSchools(query: string) {
  const supabase = createSupabaseComponentClient();
  const { data, error } = await supabase
    .from("school")
    .select()
    .ilike("name", `%${query}%`);

  if (error) throw error;
  return data;
}
