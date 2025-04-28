/* eslint-disable @typescript-eslint/no-explicit-any */

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useLayoutEffect,
} from "react";
import { useRouter } from "next/router";
import type { GetServerSidePropsContext } from "next";
import { useQuery } from "@tanstack/react-query";
import type { RealtimeChannel, User } from "@supabase/supabase-js";
import {
  EditorContent,
  useEditor,
  type Editor as TiptapEditor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import debounce from "lodash.debounce";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { getServer, getServerMembers } from "@/utils/supabase/queries/server";
import { getNotes } from "@/utils/supabase/queries/note";
import { getChannels } from "@/utils/supabase/queries/channel";
import ServerHeader from "@/components/server/server-header";
import { ServerUserSidebar } from "@/components/server/server-user-sidebar";
import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { Button } from "@/components/ui/button";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import TextStyle from "@tiptap/extension-text-style";
import FontSize from "tiptap-extension-font-size";
import { Bold, Italic } from "lucide-react";
import clsx from "clsx";

export type NotePageProps = { user: User };

export default function NotePage({ user }: NotePageProps) {
  const router = useRouter();
  const supabase = createSupabaseComponentClient();
  const { serverId, noteId } = router.query as {
    serverId: string;
    noteId: string;
  };
  const lastRemoteJSON = useRef<any>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const presenceRef = useRef<RealtimeChannel | null>(null);
  const hasSubscribedPresence = useRef(false);

  useEffect(() => {
    if (!serverId || !user.id || hasSubscribedPresence.current) return;
    hasSubscribedPresence.current = true;

    const pchan = supabase.channel(`presence-${serverId}`, {
      config: { presence: { key: user.id } },
    });

    pchan
      .on("presence", { event: "sync" }, () =>
        setOnlineUsers(Object.keys(pchan.presenceState()))
      )
      .on("presence", { event: "join" }, ({ key }) =>
        setOnlineUsers((prev) => [...prev, key])
      )
      .on("presence", { event: "leave" }, ({ key }) =>
        setOnlineUsers((prev) => prev.filter((id) => id !== key))
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") pchan.track({ user_id: user.id });
      });

    presenceRef.current = pchan;
    return () => {
      hasSubscribedPresence.current = false;
      if (presenceRef.current) {
        supabase.removeChannel(presenceRef.current);
        presenceRef.current = null;
      }
    };
  }, [supabase, serverId, user.id]);

  const [content, setContent] = useState<any>(null);

  useEffect(() => {
    if (!noteId) return;
    setContent(null);

    supabase
      .from("note")
      .select("content")
      .eq("id", noteId)
      .single()
      .then(({ data }) => {
        if (data?.content) {
          try {
            setContent(JSON.parse(data.content));
          } catch {
            setContent(data.content);
          }
        }
      });
  }, [supabase, noteId]);

  const debouncedOnUpdate = useRef(
    debounce(({ editor }: { editor: TiptapEditor }) => {
      const json = editor.getJSON();
      handleLocalChange(json);
      handleUserTyping();
    }, 500)
  ).current;

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      FontSize,
    ],
    content: content ?? "",
    onUpdate: debouncedOnUpdate,
  });
  const editorRef = useRef<TiptapEditor | null>(null);
  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  const isApplyingRemote = useRef(false);
  useEffect(() => {
    if (editor && content != null) {
      isApplyingRemote.current = true;
      editor.commands.insertContent(content);
    }
  }, [editor, content]);

  useEffect(() => {
    if (editor) {
      isApplyingRemote.current = true;
      editor.commands.clearContent();
    }
  }, [editor, noteId]);

  const channelRef = useRef<RealtimeChannel | null>(null);

  const handleRemoteUpdate = useCallback((remoteContent: any) => {
    if (!editorRef.current) return;
    isApplyingRemote.current = true;
    setContent(remoteContent);
    editorRef.current.commands.insertContent(remoteContent);
  }, []);

  useEffect(() => {
    if (!noteId) return;

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const nchan = supabase.channel(`note-${noteId}`, {
      config: { broadcast: { self: false } },
    });

    nchan
      .on("broadcast", { event: "note_update" }, ({ payload }) => {
        if (payload?.content) handleRemoteUpdate(payload.content);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log(`Subscribed to note-${noteId}`);
        }
      });

    channelRef.current = nchan;
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [supabase, noteId, handleRemoteUpdate]);

  const saveContent = useCallback(
    async (doc: any) => {
      await supabase
        .from("note")
        .update({ content: JSON.stringify(doc) })
        .eq("id", noteId);
    },
    [supabase, noteId]
  );

  const debouncedSaveRef = useRef(debounce(saveContent, 200));

  const isTyping = useRef(false);

  const typingTimeout = useRef<number | null>(null);
  const bufferedRemote = useRef<any>(null);

  const applyRemoteUpdate = useCallback((remoteContent: any) => {
    if (!editorRef.current) return;
    isApplyingRemote.current = true;
    setContent(remoteContent);
    editorRef.current.commands.insertContent(remoteContent);
  }, []);

  function handleUserTyping() {
    isTyping.current = true;
    if (typingTimeout.current !== null) {
      clearTimeout(typingTimeout.current);
    }
    typingTimeout.current = window.setTimeout(() => {
      isTyping.current = false;

      if (bufferedRemote.current) {
        applyRemoteUpdate(bufferedRemote.current);
        bufferedRemote.current = null;
      }
    }, 500);
  }

  useEffect(() => {
    debouncedSaveRef.current = debounce(saveContent, 200);
    return () => {
      debouncedSaveRef.current.cancel();
    };
  }, [saveContent]);

  const handleLocalChange = useCallback((newContent: any) => {
    if (isApplyingRemote.current) {
      isApplyingRemote.current = false;
    } else {
      setContent(newContent);
      channelRef.current?.send({
        type: "broadcast",
        event: "note_update",
        payload: { content: newContent },
      });
      debouncedSaveRef.current(newContent);
    }
  }, []);

  const { data: server } = useQuery({
    queryKey: ["server", serverId],
    queryFn: () => getServer(supabase, serverId),
    enabled: !!serverId,
  });
  const { data: members } = useQuery({
    queryKey: ["members", serverId],
    queryFn: () => getServerMembers(supabase, serverId),
    enabled: !!serverId,
  });
  const { data: notes } = useQuery({
    queryKey: ["note", serverId],
    queryFn: () => getNotes(supabase, serverId),
    enabled: !!serverId,
  });
  const { data: channels } = useQuery({
    queryKey: ["channels", serverId],
    queryFn: () => getChannels(supabase, serverId),
    enabled: !!serverId,
  });
  useLayoutEffect(() => {
    if (!editor || content == null) return;

    const { from, to } = editor.state.selection;

    editor.commands.setContent(content, false);

    editor.commands.setTextSelection({ from, to });
  }, [editor, content]);

  function FontSizeDropdown({ editor }: { editor: TiptapEditor | null }) {
    const sizes = Array.from({ length: 48 - 8 + 1 }, (_, i) => 8 + i);

    const currentSize =
      editor?.getAttributes("textStyle").fontSize?.replace(/px$/, "") || "16";
    return (
      <select
        className="bg-transparent border-none focus:outline-none text-sm"
        aria-label="Select font size"
        value={currentSize}
        onChange={(e) => {
          editor?.chain().focus().setFontSize(`${e.target.value}px`).run();
        }}
      >
        {sizes.map((size) => (
          <option key={size} value={size}>
            {size}px
          </option>
        ))}
      </select>
    );
  }
  useEffect(() => {
    if (!editor || content == null) return;

    if (lastRemoteJSON.current === content) return;

    lastRemoteJSON.current = content;

    const { from, to } = editor.state.selection;
    editor.commands.setContent(content, false);
    editor.commands.setTextSelection({ from, to });
  }, [editor, content]);

  return (
    <div className="flex flex-col w-full h-screen">
      <ServerHeader
        user={user}
        selectedServer={server ?? undefined}
        selectedNote={
          notes?.find((n) => n.id === noteId) ?? {
            id: noteId,
            title: "Untitled",
          }
        }
      />

      <div className="flex flex-row grow">
        <ServerChannelSidebar
          user={user}
          notes={notes}
          channels={channels}
          selectedNoteId={noteId}
        />

        <div className="flex flex-col grow max-h-[calc(100vh-56px)]">
          <div className="flex items-center gap-2 px-2 py-2 border-b bg-muted">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => editor?.chain().focus().toggleBold().run()}
              className={clsx(
                "px-2 py-1 rounded transition-colors",
                "hover:bg-gray-500 active:bg-gray-700",
                { "bg-indigo-300 text-black": editor?.isActive("bold") }
              )}
            >
              <Bold size={18} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              className={clsx(
                "px-2 py-1 rounded transition-colors",
                "hover:bg-gray-500 active:bg-gray-700",
                { "bg-indigo-300 text-black": editor?.isActive("italic") }
              )}
            >
              <Italic size={18} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
              className={clsx(
                "px-2 py-1 rounded transition-colors",
                "hover:bg-gray-500 active:bg-gray-700",
                { "bg-indigo-300 text-black": editor?.isActive("underline") }
              )}
            >
              U
            </Button>
            <FontSizeDropdown editor={editor} />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => editor?.chain().focus().setTextAlign("left").run()}
              className={clsx(
                "px-2 py-1 rounded transition-colors",
                "hover:bg-gray-500 active:bg-gray-700",
                {
                  "bg-indigo-300 text-black": editor?.isActive({
                    textAlign: "left",
                  }),
                }
              )}
            >
              Left
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                editor?.chain().focus().setTextAlign("center").run()
              }
              className={clsx(
                "px-2 py-1 rounded transition-colors w-auto",
                "hover:bg-gray-500 active:bg-gray-700",
                {
                  "bg-indigo-300 text-black": editor?.isActive({
                    textAlign: "center",
                  }),
                }
              )}
            >
              Center
            </Button>
          </div>

          <div className="flex flex-col flex-1 p-4 rounded shadow overflow-wrap min-h-0">
            {editor ? (
              <EditorContent
                editor={editor}
                onClick={(e) => {
                  const el = e.target as HTMLElement;
                  if (!el.closest(".ProseMirror")) {
                    editor?.chain().focus("end").run();
                  }
                }}
                className="flex-1 h-full focus:outline-none focus:ring-0"
                aria-label="Note editor"
                role="textbox"
                aria-multiline="true"
              />
            ) : (
              <div className="text-muted">Loading editor...</div>
            )}
          </div>
        </div>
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

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const supabase = createSupabaseServerClient(context);
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData?.user) {
    return { redirect: { destination: "/login", permanent: false } };
  }
  return { props: { user: userData.user } };
}
