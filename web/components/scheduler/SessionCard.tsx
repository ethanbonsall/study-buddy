"use client";

import { CalendarDays, X } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import type { StudySession } from "@/utils/supabase/models/session";
import Image from "next/image";

interface Props {
  session: StudySession;
  userId: string | null;
  onDelete?: () => void;
}

interface RSVP {
  user_id: string;
  profile: {
    avatar_url: string;
  };
}

export default function SessionCard({ session, userId, onDelete }: Props) {
  const supabase = createSupabaseComponentClient();
  const [rsvps, setRsvps] = useState<RSVP[]>([]);
  const [isGoing, setIsGoing] = useState(false);
  const [participantLimit] = useState(10);

  const fetchRsvps = useCallback(async () => {
    const { data } = await supabase
      .from("session_connection")
      .select("user_id, profile:profile(avatar_url)")
      .eq("session_id", session.id);

    if (data) {
      const cleaned: RSVP[] = data.map((r) => ({
        user_id: r.user_id,
        profile: Array.isArray(r.profile) ? r.profile[0] : r.profile,
      }));

      setRsvps(cleaned);
      if (userId && cleaned.some((r) => r.user_id === userId)) {
        setIsGoing(true);
      } else {
        setIsGoing(false);
      }
    }
  }, [supabase, session.id, userId]);

  const handleRSVP = async () => {
    if (!userId) return;

    if (isGoing) {
      await supabase
        .from("session_connection")
        .delete()
        .eq("user_id", userId)
        .eq("session_id", session.id);
      setIsGoing(false);
    } else {
      await supabase.from("session_connection").insert({
        user_id: userId,
        session_id: session.id,
      });
      setIsGoing(true);
    }
  };

  useEffect(() => {
    fetchRsvps();

    const channel = supabase
      .channel(`session-connection-${session.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "session_connection",
          filter: `session_id=eq.${session.id}`,
        },
        () => fetchRsvps()
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "session_connection",
          filter: `session_id=eq.${session.id}`,
        },
        () => fetchRsvps()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session.id, userId, fetchRsvps, supabase]);

  const handleDelete = async () => {
    await supabase
      .from("session_connection")
      .delete()
      .eq("session_id", session.id);
    const { error } = await supabase
      .from("session")
      .delete()
      .eq("id", session.id);
    if (!error && onDelete) onDelete();
  };

  const isSessionFull = rsvps.length >= participantLimit;

  return (
    <div className="bg-white text-black rounded-2xl p-6 shadow relative">
      <button
        onClick={handleDelete}
        className="absolute top-3 left-3 text-gray-400 hover:text-red-500"
      >
        <X size={20} />
      </button>

      <h3 className="text-2xl font-semibold mb-2">{session.title}</h3>

      <div className="text-sm text-gray-600 mb-1 flex items-center gap-2">
        <CalendarDays size={16} />
        {new Date(session.time).toLocaleString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          weekday: "short",
          month: "short",
          day: "numeric",
        })}
      </div>

      <div className="text-sm text-gray-600 mb-4">
        {`${session.course?.major} ${session.course?.section}`}
      </div>

      <div className="mb-4">
        <p className="text-sm font-medium mb-1">People Going</p>
        <div className="flex items-center gap-2 flex-wrap">
          {rsvps.map((rsvp) => (
            <Image
              key={rsvp.user_id}
              src={rsvp.profile.avatar_url}
              alt="User avatar"
              width={32}
              height={32}
              className="rounded-full border-2 border-white"
            />
          ))}
        </div>
      </div>

      <button
        onClick={handleRSVP}
        disabled={!isGoing && isSessionFull}
        className={`mt-2 px-4 py-2 rounded text-sm font-medium transition ${
          isGoing
            ? "bg-green-600 text-white hover:bg-green-700"
            : isSessionFull
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-blue-600 text-white hover:bg-blue-700"
        }`}
      >
        {isGoing ? "Cancel RSVP ❌" : isSessionFull ? "Session Full" : "RSVP"}
      </button>
    </div>
  );
}
