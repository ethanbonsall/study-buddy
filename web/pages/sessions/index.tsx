import { useEffect, useState, useCallback } from "react";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import type { StudySession } from "@/utils/supabase/models/session";
import CreateSessionForm from "@/components/scheduler/CreateSessionForm";
import SessionCard from "@/components/scheduler/SessionCard";
import Calendar from "@/components/scheduler/Calendar";

export default function StudySessionsPage() {
  const supabase = createSupabaseComponentClient();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  
  const fetchSessions = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    
    if (!user) {
      setUserId("mock-user");
      setSessions([
        {
          id: "mock-1",
          title: "CHEMISTRY STUDY",
          course_id: "mock-course-id",
          course: { title: "Davis Library" },
          owner: "fake-user-id",
          time: new Date().toISOString(),
        },
        {
          id: "mock-2",
          title: "CHEMISTRY STUDY",
          course_id: "mock-course-id",
          course: { title: "Sitterson Hall FB009" },
          owner: "fake-user-id",
          time: new Date(Date.now() + 3600000).toISOString(),
        },
      ]);
      return;
    }
    
    setUserId(user.id);
    const { data } = await supabase
      .from("session")
      .select("*, course(title)")
      .order("time", { ascending: false });
    
    if (data) setSessions(data as StudySession[]);
  }, [supabase]);
  
  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);
  
  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-primary">Study Sessions</h1>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              userId={userId}
              onDelete={fetchSessions}
            />
          ))}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white text-black rounded-2xl shadow p-6">
            <h2 className="text-xl font-bold mb-2">Create a Study Group</h2>
            <p className="text-sm text-gray-600 mb-4">
              Enter information below to create your study group.
            </p>
            <CreateSessionForm userId={userId} onCreate={fetchSessions} />
          </div>
          <div className="bg-white text-black rounded-2xl shadow p-6 flex justify-center items-center">
            <Calendar sessions={sessions} />
          </div>
          <div className="bg-white text-black rounded-2xl shadow p-6 w-full h-full flex flex-col justify-center ">
            <h2 className="text-xl font-bold mb-4">Invite Your Friend</h2>
            <input
              type="email"
              placeholder="Enter your email address"
              className="w-full border px-3 py-2 rounded mb-4 max-w-sm"
            />
            <button className="bg-primary text-white px-4 py-2 rounded hover:bg-blue-700 transition duration-200">
              Invite
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}