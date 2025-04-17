/**
 * Single item in the server note sidebar.
 *
 * @author Ajay Gandecha <ajay@cs.unc.edu>
 * @author Jade Keegan <jade@cs.unc.edu>
 */

import { cn } from "@/lib/utils";
import { useRouter } from "next/router";
import { z } from "zod";
import { StickyNote } from "lucide-react";
import { useState } from "react";
import { Note } from "@/utils/supabase/models/note";
import NoteOptions from "./note-options";

type ServerNoteSidebarItemProps = {
  note: z.infer<typeof Note>;
  selectedNoteId?: string;
};

export default function ServerNoteSidebarItem({
  note,
  selectedNoteId,
}: ServerNoteSidebarItemProps) {
  const router = useRouter();
  const [isHovering, setIsHovering] = useState<boolean>(false);

  return (
    <div
      className={cn(
        "flex flex-row items-center hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:rounded-lg gap-2 px-2 text-base leading-tight whitespace-nowrap text-muted-foreground",
        note.id === selectedNoteId || isHovering
          ? "bg-sidebar-accent text-sidebar-accent-foreground rounded-lg"
          : ""
      )}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      key={note.id}
      onClick={() => router.push(`/${router.query.serverId}/note/${note.id}`)}
    >
      <StickyNote className="size-6 my-2" /> {note.title || "Untitled Note"}
      <div className="ml-auto">
        <NoteOptions note={note} hovering={isHovering} />
      </div>
    </div>
  );
}
