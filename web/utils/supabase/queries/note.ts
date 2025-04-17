/**
 * This file contains queries for interacting with the note table in the database.
 *
 * @author Ajay Gandecha <yourname@unc.edu>
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { Note } from "../models/note"; // Adjusted the path to match the correct location of the note.ts file

// Get all notes for a server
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

// Create a new note for a server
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

// Update note content or metadata
export const editNote = async (
  supabase: SupabaseClient,
  note: Partial<z.infer<typeof Note>> & { id: string }
): Promise<void> => {
  const { error } = await supabase.from("note").update(note).eq("id", note.id);

  if (error) {
    throw new Error(`Error updating note: ${error.message}`);
  }
};

// Delete a note
export const deleteNote = async (
  supabase: SupabaseClient,
  noteId: string
): Promise<void> => {
  const { error } = await supabase.from("note").delete().eq("id", noteId);

  if (error) {
    throw new Error(`Error deleting note: ${error.message}`);
  }
};
