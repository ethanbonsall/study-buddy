"use client";

import type { StudySession } from "@/utils/supabase/models/session";
import { useState } from "react";

interface Props {
  sessions: StudySession[];
}

export default function Calendar({ sessions }: Props) {
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });

  const filtered = sessions.filter((session) => {
    const sessionDate = new Date(session.time).toISOString().split("T")[0];
    return sessionDate === selectedDate;
  });

  return (
    <div className="w-full">
      <div className="flex flex-col gap-2 mb-4">
        <label htmlFor="selectedDate" className="text-text">
          Select A Date
        </label>
        <input
          id="selectedDate"
          type="date"
          className="border px-3 py-2 rounded w-full"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          style={{
            colorScheme: "light",
          }}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-gray-600">No sessions on this date.</p>
      ) : (
        <ul className="space-y-2">
          {filtered.map((session) => {
            const time = new Date(session.time).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <li key={session.id} className="text-sm text-black">
                <strong>{session.title}</strong> – {time} @{" "}
                {session.course?.title || "Unknown"}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
