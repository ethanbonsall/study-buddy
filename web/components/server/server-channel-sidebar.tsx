/**
 * Sidebar that is used on the left-hand side of servers to show the channels
 * in the server.
 *
 * @author Ajay Gandecha <ajay@cs.unc.edu>
 * @author Jade Keegan <jade@cs.unc.edu>
 */
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";
import { NavUser } from "../sidebar/nav-user";
import { ScrollArea } from "../ui/scroll-area";
import { z } from "zod";
import { Channel } from "@/utils/supabase/models/channel";
import { Separator } from "../ui/separator";
import ServerChannelSidebarItem from "./server-channel-sidebar-item";
import { Fragment } from "react";
import { User } from "@supabase/supabase-js";
import { Note } from "@/utils/supabase/models/note";
import ServerNoteSidebarItem from "./server-note-sidebar-item";
import ServerSessionsSidebarItem from "./server-sessions-sidebar-item";
import ServerPomodoroSidebarItem from "./server-pomodoro-sidebar-item";
import ServerRMPSidebarItem from "./rmp-sidebar-item";
import { Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { cn } from "@/lib/utils";

type ServerChannelSidebarProps = {
  user: User;
  channels?: z.infer<typeof Channel>[];
  notes?: z.infer<typeof Note>[];
  selectedChannelId?: string;
  selectedNoteId?: string;
} & React.ComponentProps<typeof Sidebar>;

export function ServerChannelSidebar({
  user,
  channels,
  selectedChannelId,
  notes,
  selectedNoteId,
  ...props
}: ServerChannelSidebarProps) {
  const router = useRouter();

  return (
    <Sidebar
      collapsible="none"
      className="hidden flex-1 md:flex min-w-[240px] max-w-[240px]"
      {...props}
    >
      <ScrollArea className="h-[calc(100vh-120px)]">
        <SidebarContent>
          {/* ---------------- TEXT CHANNELS ---------------- */}
          {channels && channels.length > 0 && (
            <SidebarGroup className="px-0">
              <SidebarGroupLabel className="font-semibold">
                TEXT CHANNELS
              </SidebarGroupLabel>
              <SidebarGroupContent>
                {channels.map((channel) => (
                  <Fragment key={channel.id}>
                    <ServerChannelSidebarItem
                      channel={channel}
                      isOnlyChannel={channels.length === 1}
                      selectedChannelId={selectedChannelId}
                    />
                  </Fragment>
                ))}
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {/* ---------------- NOTES SECTION ---------------- */}
          {notes && notes.length > 0 && (
            <SidebarGroup className="px-0 mt-6">
              <SidebarGroupLabel className="font-semibold">
                NOTES
              </SidebarGroupLabel>
              <SidebarGroupContent>
                {notes.map((note) => (
                  <Fragment key={note.id}>
                    <ServerNoteSidebarItem
                      note={note}
                      selectedNoteId={selectedNoteId}
                    />
                  </Fragment>
                ))}
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {/* ---------------- STUDY TOOLS SECTION ---------------- */}
          <SidebarGroup className="px-0 mt-6">
            <SidebarGroupLabel className="font-semibold">
              STUDY TOOLS
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <ServerSessionsSidebarItem />
              <ServerPomodoroSidebarItem />
            </SidebarGroupContent>
          </SidebarGroup>
          {/* ---------------- RMP SECTION ---------------- */}
          <SidebarGroup className="px-0 mt-6">
            <SidebarGroupLabel className="font-semibold">
              Rate
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <ServerRMPSidebarItem />
            </SidebarGroupContent>
          </SidebarGroup>
          {/* ---------------- STUDY ROOMS SECTION ---------------- */}
          <SidebarGroup className="px-0">
            <SidebarGroupLabel className="font-semibold">STUDY ROOMS</SidebarGroupLabel>
            <SidebarGroupContent>
              <Link href="/study-rooms">
                <div className={cn(
                  "flex items-center gap-2 px-4 py-2 hover:bg-gray-800",
                  router.pathname === "/study-rooms" && "bg-gray-800"
                )}>
                  <Users size={16} />
                  <span>Study Rooms</span>
                </div>
              </Link>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </ScrollArea>
      <Separator />
      <SidebarFooter className="bottom-0">
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
