"use client";

import type { StudySession } from "@/utils/supabase/models/session";
import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";

interface Props {
  sessions: StudySession[];
}

export default function CalendarView({ sessions }: Props) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date()
  );

  const filtered = sessions.filter((session) => {
    const sessionDate = new Date(session.time).toDateString();
    const selected = selectedDate?.toDateString();
    return sessionDate === selected;
  });

  return (
    <div className="w-full">
      <div className="flex flex-col gap-2 mb-4">
        <label className="text-text text-sm font-medium">Select a Date</label>
        <Popover>
          <PopoverTrigger asChild>
            <button className="w-full px-3 py-2 border border-primary/30 bg-primary text-text rounded-md flex justify-between items-center">
              <span>
                {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
              </span>
              <CalendarIcon className="w-4 h-4 opacity-50" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0 bg-primary text-text">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => setSelectedDate(date ?? undefined)}
              className="rounded-md bg-secondary text-text"
            />
          </PopoverContent>
        </Popover>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-text">No sessions on this date.</p>
      ) : (
        <ul className="space-y-2">
          {filtered.map((session) => {
            const time = new Date(session.time).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <li key={session.id} className="text-sm text-text">
                <strong>{session.title}</strong> – {time} @
                {`${session.course?.major} ${session.course?.section}`}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
