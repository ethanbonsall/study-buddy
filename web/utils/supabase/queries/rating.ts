import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

const supabase = createSupabaseComponentClient();

export async function getProfessorAverageScore(professorId: string) {
  const { data, error } = await supabase
    .from("professor_rating")
    .select("rating")
    .eq("professor_id", professorId);

  if (error) throw error;

  if (!data || data.length === 0) return { average: null, count: 0 };

  const total = data.reduce((sum, r) => sum + r.rating, 0);
  return {
    average: total / data.length,
    count: data.length,
  };
}

export async function getUserRatingForProfessor(
  userId: string,
  professorId: string
) {
  const { data, error } = await supabase
    .from("professor_rating")
    .select("*")
    .eq("user_id", userId)
    .eq("professor_id", professorId)
    .single();

  if (error && error.code !== "PGRST116") throw error; // Not found

  return data ?? null;
}

export async function upsertUserRating(
  userId: string,
  professorId: string,
  rating: number,
  comment?: string
) {
  const { error } = await supabase.from("professor_rating").upsert(
    [
      {
        user_id: userId,
        professor_id: professorId,
        rating,
        comment,
      },
    ],
    { onConflict: "user_id,professor_id" }
  );

  if (error) throw error;
}
