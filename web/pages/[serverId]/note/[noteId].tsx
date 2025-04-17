import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import ServerHeader from "@/components/server/server-header";
import { ServerUserSidebar } from "@/components/server/server-user-sidebar";
import { Button } from "@/components/ui/button";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { getServer, getServerMembers } from "@/utils/supabase/queries/server";
import { RealtimeChannel, User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GetServerSidePropsContext } from "next";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { getNotes } from "@/utils/supabase/queries/note";
import { getChannels } from "@/utils/supabase/queries/channel";
import { Bold, Italic } from "lucide-react";

export type NotePageProps = { user: User };
export default function NotePage({ user }: NotePageProps) {
  const queryUtils = useQueryClient();
  const router = useRouter();
  const supabase = createSupabaseComponentClient();
  const [noteContent, setNoteContent] = useState("");
  const { serverId, noteId } = router.query;
  const editorRef = useRef<HTMLDivElement | null>(null);

  const { data: note } = useQuery({
    queryKey: ["note", noteId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("note")
        .select("id, title, content")
        .eq("id", noteId as string)
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!noteId,
  });

  useEffect(() => {
    if (!noteId) return;

    const channel = supabase
      .channel("realtime:note")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "note",
          filter: `id=eq.${noteId}`,
        },
        (payload) => {
          setNoteContent(payload.new.content);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [noteId, supabase]);
  useEffect(() => {
    if (note?.content) {
      setNoteContent(note.content);
    } else {
      setNoteContent("");
    }
  }, [noteId, note]);

  useEffect(() => {
    if (editorRef.current && noteContent) {
      if (editorRef.current.innerHTML !== noteContent) {
        editorRef.current.innerHTML = noteContent;
      }
    }
  }, [noteContent]);

  useEffect(() => {
    setNoteContent(note?.content || "");
  }, [note]);

  // Hook into utilities
  useEffect(() => {
    const timeout = setTimeout(async () => {
      if (!noteId) return;
      const { error } = await supabase
        .from("note")
        .update({ content: noteContent })
        .eq("id", noteId);

      if (error) {
        console.error("Failed to save note:", error.message);
      }
    }, 1000);

    return () => clearTimeout(timeout);
  }, [noteContent, noteId, supabase]);

  // Fetch the currently selected server
  // Get the current server
  const { data: server } = useQuery({
    queryKey: ["server", serverId],
    queryFn: async () => {
      return await getServer(supabase, serverId as string);
    },
    enabled: !!serverId,
  });

  // Fetch the members for the currently selected server
  const { data: members } = useQuery({
    queryKey: ["members", serverId],
    queryFn: async () => {
      return await getServerMembers(supabase, serverId as string);
    },
    enabled: !!serverId,
  });

  // Store all of the users who are currently "online" (using the app). Here, we just
  // store user IDs.
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  // Define functions to handle how the online users state is muated when users join
  // and leave the app.
  const onUserJoin = (joiningUserIds: string[]) => {
    setOnlineUsers((prevUsers) => [...prevUsers, ...joiningUserIds]);
  };
  const onUserLeave = (leavingUserIds: string[]) => {
    setOnlineUsers((prevUsers) =>
      prevUsers.filter((user) => !leavingUserIds.includes(user))
    );
  };

  const alreadySubscribed = useRef(false);
  const presenceSubscriptionRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!supabase || !user?.id || !serverId) return;
    if (alreadySubscribed.current) return;

    alreadySubscribed.current = true;

    console.log("Setting up presence subscription with user ID:", user.id);
    const channelName = `presence-${serverId}`;

    const presenceSubscription = supabase.channel(channelName, {
      config: { presence: { key: user.id } },
    });

    presenceSubscription
      .on("presence", { event: "sync" }, () => {
        const state = presenceSubscription!.presenceState();
        console.log("Sync presence state:", state);
        setOnlineUsers(Object.keys(state));
      })
      .on("presence", { event: "join" }, ({ key }) => {
        console.log("User joined:", key);
        onUserJoin([key]);
      })
      .on("presence", { event: "leave" }, ({ key }) => {
        console.log("User left:", key);
        onUserLeave([key]);
      });

    presenceSubscription.subscribe((status) => {
      console.log("Subscription status:", status);

      if (status === "SUBSCRIBED") {
        console.log("Presence subscription successful.");
        presenceSubscription!.track({
          user_id: user.id,
          online_at: new Date().toISOString(),
        });
      }

      if (status === "CLOSED") {
        console.warn("Presence subscription closed.");
      }

      if (status === "TIMED_OUT") {
        console.warn("Presence subscription timed out.");
      }
    });

    presenceSubscriptionRef.current = presenceSubscription;

    return () => {
      console.log("Unsubscribing from presence channel.");
      alreadySubscribed.current = false;

      if (presenceSubscriptionRef.current) {
        supabase.removeChannel(presenceSubscriptionRef.current);
        presenceSubscriptionRef.current = null;
      }
    };
  }, [supabase, user?.id, serverId]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (!noteId || !user.id) return;

    let typingSubscription: RealtimeChannel | null = null;

    const setupSubscription = async () => {
      typingSubscription = supabase.channel(`note-${noteId}`);

      typingSubscription
        .on("broadcast", { event: "typingStart" }, ({ payload }) => {
          const userId = payload.user_id;
          if (userId === user.id) return;
          setTypingUsers((prev) =>
            prev.includes(userId) ? prev : [...prev, userId]
          );
        })
        .on("broadcast", { event: "typingEnd" }, ({ payload }) => {
          const userId = payload.user_id;
          setTypingUsers((prev) => prev.filter((id) => id !== userId));
        });

      await typingSubscription.subscribe();
    };

    setupSubscription();

    return () => {
      if (typingSubscription) {
        supabase.removeChannel(typingSubscription);
      }
    };
  }, [noteId, supabase, user.id]);

  useEffect(() => {
    if (!noteId || !user.id) return;

    const eventType = isTyping ? "typingStart" : "typingEnd";
    supabase.channel(`note-${noteId}`).send({
      type: "broadcast",
      event: eventType,
      payload: { user_id: user.id },
    });
  }, [isTyping, noteId, user.id, supabase]);

  useEffect(() => {
    if (!serverId || !noteId) return;

    const setupUserChangeSubscription = async () => {
      const userChangeChannel = supabase.channel("user-change");

      userChangeChannel.on("broadcast", { event: "userStatusChange" }, () => {
        queryUtils.refetchQueries({ queryKey: ["members", serverId] });
        queryUtils.refetchQueries({ queryKey: ["note", noteId] });
      });

      await userChangeChannel.subscribe();

      return () => {
        supabase.removeChannel(userChangeChannel);
      };
    };

    const cleanupPromise = setupUserChangeSubscription();
    return () => {
      cleanupPromise.then((cleanup) => cleanup && cleanup());
    };
  }, [serverId, noteId, supabase, queryUtils]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { data: notes } = useQuery({
    queryKey: ["notes", serverId],
    queryFn: () => getNotes(supabase, serverId as string),
    enabled: !!serverId,
  });
  const { data: channels } = useQuery({
    queryKey: ["channels", serverId],
    queryFn: async () => {
      return await getChannels(supabase, serverId as string);
    },
    enabled: !!serverId,
  });

  function getFontSizeValue(value: string) {
    switch (value) {
      case "3":
        return "3"; // Normal
      case "4":
        return "4"; // Large
      case "5":
        return "5"; // Larger
      default:
        return "3";
    }
  }
  useEffect(() => {
    if (editorRef.current && noteContent) {
      editorRef.current.innerHTML = noteContent;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col w-full h-screen max-h-screen overflow-hidden">
      <ServerHeader
        user={user}
        selectedServer={server ?? undefined}
        selectedNote={note}
      />

      <div className="flex flex-row grow">
        {/* Note sidebar */}
        <ServerChannelSidebar
          user={user}
          notes={notes}
          channels={channels}
          selectedNoteId={!!noteId ? (noteId as string) : undefined}
        />

        <div className="flex flex-col grow max-h-[calc(100vh-56px)]">
          {/* Toolbar */}
          <div className="flex items-center gap-2 px-2 py-2 border-b bg-muted">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => document.execCommand("bold")}
            >
              <Bold size={18} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => document.execCommand("italic")}
            >
              <Italic size={18} />
            </Button>
            <select
              className="text-sm bg-muted rounded px-2 py-1 border"
              onChange={(e) =>
                document.execCommand(
                  "fontSize",
                  false,
                  getFontSizeValue(e.target.value)
                )
              }
            >
              <option value="3">Normal</option>
              <option value="4">Large</option>
              <option value="5">Larger</option>
            </select>
          </div>
          <div className="flex flex-col grow h-full p-2 overflow-y-auto">
            <div
              contentEditable
              ref={editorRef}
              onInput={(e) => setNoteContent(e.currentTarget.innerHTML)}
              className="w-full h-full grow bg-sidebar outline-none p-2 rounded text-foreground"
            />
          </div>
        </div>
        {/* User sidebar */}
        <ServerUserSidebar
          server={server ?? undefined}
          serverMembers={members ?? []}
          onlineUserIds={onlineUsers}
          userId={user.id}
          className="overflow-visible"
        />
      </div>
    </div>
  );
}

// The `getServerSideProps` function is used to fetch the user data and on
// the server side before rendering the page to both pre-load the Supabase
// user and profile data. If the user is not logged in, we can catch this
// here and redirect the user to the login page.
export async function getServerSideProps(context: GetServerSidePropsContext) {
  // Create the supabase context that works specifically on the server and
  // pass in the context.
  const supabase = createSupabaseServerClient(context);

  // Attempt to load the user data
  const { data: userData, error: userError } = await supabase.auth.getUser();

  // If the user is not logged in, redirect them to the login page.
  if (userError || !userData) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  // Return the user and profile as props.
  return {
    props: {
      user: userData.user,
    },
  };
}
