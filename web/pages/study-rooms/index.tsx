import { GetServerSidePropsContext } from "next";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { User } from "@supabase/supabase-js";
import { StudyRoom } from "@/types/study-room";
import { StudyRoomList } from "@/components/study/study-room-list";
import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { useState, useEffect } from "react";
import { CreateStudyRoomDialog } from "@/components/study/create-study-room-dialog";

interface StudyRoomsPageProps {
  user: User;
  initialRooms: StudyRoom[];
}

export default function StudyRoomsPage({ user, initialRooms }: StudyRoomsPageProps) {
  const [rooms, setRooms] = useState<StudyRoom[]>(initialRooms);
  const supabase = createSupabaseComponentClient();

  useEffect(() => {
    // Initial fetch of rooms
    const fetchRooms = async () => {
      const { data } = await supabase
        .from('study_rooms')
        .select('*, course(*)')
        .order('created_at', { ascending: false });
      if (data) setRooms(data);
    };

    fetchRooms();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('study_rooms_channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'study_rooms' },
        fetchRooms
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  return (
    <div className="flex h-screen">
      <ServerChannelSidebar user={user} />
      <main className="flex-1 p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Study Rooms</h1>
          <CreateStudyRoomDialog onRoomCreated={async () => {
            const { data } = await supabase
              .from('study_rooms')
              .select('*, course(*)')
              .order('created_at', { ascending: false });
            if (data) setRooms(data);
          }} />
        </div>
        
        {Array.isArray(rooms) && rooms.length > 0 ? (
          <StudyRoomList rooms={rooms} user={user} />
        ) : (
          <div className="text-center py-10">
            <p className="text-muted-foreground">No study rooms available.</p>
            <p className="text-sm text-muted-foreground mt-1">Create one to get started!</p>
          </div>
        )}
      </main>
    </div>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const supabase = createSupabaseServerClient(context);
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  const { data: rooms } = await supabase
    .from("study_rooms")
    .select("*, course(*)")
    .order("created_at", { ascending: false });

  console.log("Initial rooms:", rooms); // Add this for debugging

  return {
    props: {
      user: userData.user,
      initialRooms: rooms || [],
    },
  };
}