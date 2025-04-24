import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

export async function createSchool({ name }: { name: string }) {
  const supabase = createSupabaseComponentClient();

  const { data: existing, error: findError } = await supabase
    .from("school")
    .select("id")
    .eq("name", name)
    .single();

  if (findError && findError.code !== "PGRST116") {
    throw new Error("Error looking up school.");
  }

  if (existing) return existing.id;

  const { data: created, error: insertError } = await supabase
    .from("school")
    .insert({ name })
    .select()
    .single();

  if (insertError || !created) {
    throw new Error("Error creating school.");
  }

  return created.id;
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
