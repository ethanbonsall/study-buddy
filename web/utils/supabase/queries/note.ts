import { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { Note } from "../models/note";

export const getNotes = async (
  supabase: SupabaseClient,
  serverId: string
): Promise<z.infer<typeof Note>[]> => {
  const { data: notes, error } = await supabase
    .from("note")
    .select("id, title, content, course_id, owner")
    .eq("server_id", serverId)
    .order("title", { ascending: true });

  if (error) {
    throw new Error(`Error fetching notes: ${error.message}`);
  }

  return Note.array().parse(notes);
};

export const createNote = async (
  supabase: SupabaseClient,
  serverId: string,
  title: string,
  owner: string
): Promise<void> => {
  const { error } = await supabase.from("note").insert({
    server_id: serverId,
    title,
    content: "",
    owner,
  });

  if (error) {
    throw new Error(`Error creating note: ${error.message}`);
  }
};

export const editNote = async (
  supabase: SupabaseClient,
  note: Partial<z.infer<typeof Note>> & { id: string }
): Promise<void> => {
  const { error } = await supabase.from("note").update(note).eq("id", note.id);

  if (error) {
    throw new Error(`Error updating note: ${error.message}`);
  }
};

export const deleteNote = async (
  supabase: SupabaseClient,
  noteId: string
): Promise<void> => {
  const { error } = await supabase.from("note").delete().eq("id", noteId);

  if (error) {
    throw new Error(`Error deleting note: ${error.message}`);
  }
};
