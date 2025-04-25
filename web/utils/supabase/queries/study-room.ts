import { SupabaseClient } from "@supabase/supabase-js";
import { StudyRoom } from "@/types/study-room";

export async function createStudyRoom(
  supabase: SupabaseClient,
  name: string,
  description: string,
  courseId: string
) {
  const { data, error } = await supabase
    .from("study_rooms")
    .insert({ name, description, course_id: courseId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getStudyRooms(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("study_rooms").select(`
      *,
      course (
        id,
        title
      )
    `);

  if (error) throw error;
  return data as StudyRoom[];
}

export async function joinStudyRoom(
  supabase: SupabaseClient,
  roomId: string,
  userId: string
) {
  // First check if user is already a participant
  const { data: existingParticipant, error: checkError } = await supabase
    .from("study_room_participants")
    .select()
    .eq("room_id", roomId)
    .eq("user_id", userId)
    .single();

  if (checkError && checkError.code !== "PGRST116") {
    // PGRST116 is the "not found" error
    throw checkError;
  }

  // If user is already a participant, just return success
  if (existingParticipant) {
    return existingParticipant;
  }

  // If not, create new participant entry
  const { data, error } = await supabase
    .from("study_room_participants")
    .insert({
      room_id: roomId,
      user_id: userId,
      joined_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function leaveStudyRoom(
  supabase: SupabaseClient,
  roomId: string,
  userId: string
) {
  const { error } = await supabase
    .from("study_room_participants")
    .delete()
    .match({ room_id: roomId, user_id: userId });

  if (error) throw error;
}

export async function sendMessage(
  supabase: SupabaseClient,
  roomId: string,
  userId: string,
  content: string
) {
  const { error } = await supabase
    .from("study_room_messages")
    .insert({ room_id: roomId, user_id: userId, content });

  if (error) throw error;
}
