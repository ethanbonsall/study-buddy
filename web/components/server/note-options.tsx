import { Edit, Settings, Trash } from "lucide-react";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { z } from "zod";
import { Note } from "@/utils/supabase/models/note";
import { editNote, deleteNote } from "@/utils/supabase/queries/note";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

type NoteOptionsProps = {
  hovering?: boolean;
  note: z.infer<typeof Note>;
};

export default function NoteOptions({ hovering, note }: NoteOptionsProps) {
  const supabase = createSupabaseComponentClient();
  const queryUtils = useQueryClient();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameText, setRenameText] = useState(note.title);
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);

  return (
    <DropdownMenu
      open={dropdownOpen}
      onOpenChange={(isOpen) => setDropdownOpen(isOpen)}
    >
      <DropdownMenuTrigger
        asChild
        className={cn(hovering || dropdownOpen ? "visible" : "invisible")}
      >
        <Button variant="ghost" size="icon" className="hover:cursor-pointer">
          <Settings className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {/* Rename Dialog */}
        <Dialog
          open={renameDialogOpen}
          onOpenChange={(isOpen) => setRenameDialogOpen(isOpen)}
        >
          <DialogTrigger asChild>
            <DropdownMenuItem
              onClick={(e) => {
                e.preventDefault();
                setRenameDialogOpen(true);
              }}
            >
              <Edit />
              Rename
            </DropdownMenuItem>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename Note</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3 py-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="name" className="text-right">
                  Note Title
                </Label>
                <Input
                  id="name"
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                disabled={renameText.length < 1}
                type="submit"
                onClick={async () => {
                  await editNote(supabase, { id: note.id, title: renameText });
                  toast("Note renamed.");
                  queryUtils.refetchQueries({ queryKey: ["notes"] });
                  setRenameDialogOpen(false);
                }}
              >
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <DropdownMenuSeparator />

        {/* Delete Dialog */}
        <AlertDialog
          open={deleteAlertOpen}
          onOpenChange={(isOpen) => setDeleteAlertOpen(isOpen)}
        >
          <AlertDialogTrigger asChild>
            <DropdownMenuItem
              onClick={(e) => {
                e.preventDefault();
                setDeleteAlertOpen(true);
              }}
              variant="destructive"
            >
              <Trash />
              Delete
            </DropdownMenuItem>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                Deleting this note is permanent and cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteAlertOpen(false)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  await deleteNote(supabase, note.id);
                  toast("Note deleted.");
                  queryUtils.refetchQueries({ queryKey: ["notes"] });
                  setDeleteAlertOpen(false);
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
