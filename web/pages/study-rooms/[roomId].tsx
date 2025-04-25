import { GetServerSidePropsContext } from "next";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { User } from "@supabase/supabase-js";
import { StudyRoom } from "@/types/study-room";
import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/router";
import { LogOut } from "lucide-react";
import { StudyRoomChat } from "@/components/study/study-room-chat";
import { StudyNotes } from '@/components/study/study-notes';

interface StudyRoomPageProps {
    user: User;
    room: StudyRoom;
}

export default function StudyRoomPage({ user, room }: StudyRoomPageProps) {
    const router = useRouter();
    const supabase = createSupabaseComponentClient();

    const handleLeaveRoom = async () => {
        try {
            await supabase
                .from('study_room_participants')
                .delete()
                .eq('room_id', room.id)
                .eq('user_id', user.id);

            router.push('/study-rooms');
        } catch (error) {
            console.error("Failed to leave room:", error);
            alert("Failed to leave room");
        }
    };

    return (
        <div className="flex h-screen">
            <ServerChannelSidebar user={user} />
            <main className="flex-1 p-6 flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold">{room.name}</h1>
                        <p className="text-muted-foreground">{room.description}</p>
                    </div>
                    <Button 
                        variant="outline" 
                        onClick={handleLeaveRoom}
                        className="gap-2"
                    >
                        <LogOut className="h-4 w-4" />
                        Leave Room
                    </Button>
                </div>
                
                <div className="flex flex-col gap-4 flex-1">
                    <div className="h-1/3">
                        <StudyNotes roomId={room.id} />
                    </div>
                    <div className="flex-1 bg-card rounded-lg border overflow-hidden">
                        <StudyRoomChat roomId={room.id} user={user} />
                    </div>
                </div>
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

    const roomId = context.params?.roomId as string;
    const { data: room, error: roomError } = await supabase
        .from("study_rooms")
        .select("*, course(*)")
        .eq("id", roomId)
        .single();

    if (roomError || !room) {
        return {
            notFound: true,
        };
    }

    // Check if user is a participant
    const { data: participant } = await supabase
        .from("study_room_participants")
        .select()
        .eq("room_id", roomId)
        .eq("user_id", userData.user.id)
        .single();

    if (!participant) {
        return {
            redirect: {
                destination: "/study-rooms",
                permanent: false,
            },
        };
    }

    return {
        props: {
            user: userData.user,
            room,
        },
    };
}