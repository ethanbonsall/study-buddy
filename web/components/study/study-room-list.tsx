import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StudyRoom } from "@/types/study-room";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { User } from "@supabase/supabase-js";
import { useRouter } from "next/router";
import { joinStudyRoom } from "@/utils/supabase/queries/study-room";
import { Search, Users, Clock } from "lucide-react";
import { format } from "date-fns";

interface StudyRoomListProps {
    rooms: StudyRoom[];
    user: User;
}

export function StudyRoomList({ rooms, user }: StudyRoomListProps) {
    const router = useRouter();
    const supabase = createSupabaseComponentClient();
    const [loading, setLoading] = useState<string>("");
    const [searchQuery, setSearchQuery] = useState("");
    const [participantCounts, setParticipantCounts] = useState<Record<string, number>>({});

    // Fetch participant counts for each room
    useEffect(() => {
        const fetchParticipantCounts = async () => {
            const counts: Record<string, number> = {};
            for (const room of rooms) {
                const { count } = await supabase
                    .from('study_room_participants')
                    .select('*', { count: 'exact', head: true })
                    .eq('room_id', room.id);
                counts[room.id] = count || 0;
            }
            setParticipantCounts(counts);
        };

        fetchParticipantCounts();
    }, [rooms, supabase]);

    const handleJoinRoom = async (roomId: string) => {
        try {
            setLoading(roomId);
            await joinStudyRoom(supabase, roomId, user.id);
            router.push(`/study-rooms/${roomId}`);
        } catch (error: unknown) {
            console.error("Failed to join room:", error);
            if (error && typeof error === 'object' && 'code' in error) {
                if (error.code === 'PGRST116') {
                    alert("Room not found");
                } else if (error.code === '23505') { // Unique constraint violation
                    // User is already a participant, just navigate
                    router.push(`/study-rooms/${roomId}`);
                } else {
                    alert("Failed to join room");
                }
            } else {
                alert("Failed to join room");
            }
        } finally {
            setLoading("");
        }
    };

    const handleLeaveRoom = async (roomId: string) => {
        try {
            setLoading(roomId);
            
            // Check if user is actually in the room first
            const { data: participant } = await supabase
                .from('study_room_participants')
                .select()
                .eq('room_id', roomId)
                .eq('user_id', user.id)
                .single();

            if (!participant) {
                alert("You're not a member of this room");
                return;
            }

            await supabase
                .from('study_room_participants')
                .delete()
                .eq('room_id', roomId)
                .eq('user_id', user.id);
            
            // Update participant count, ensuring it doesn't go below 0
            const currentCount = participantCounts[roomId] || 0;
            const newCount = Math.max(0, currentCount - 1);
            setParticipantCounts(prev => ({ ...prev, [roomId]: newCount }));
            
        } catch (error) {
            console.error("Failed to leave room:", error);
            alert("Failed to leave room");
        } finally {
            setLoading("");
        }
    };

    // Filter rooms based on search query
    const filteredRooms = rooms.filter(room => 
        room.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        room.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        room.course?.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                <Input
                    className="pl-10"
                    placeholder="Search rooms..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRooms.map((room) => (
                    <Card key={room.id}>
                        <CardHeader>
                            <CardTitle>{room.name}</CardTitle>
                            {room.course && (
                                <p className="text-sm text-muted-foreground">{room.course.title}</p>
                            )}
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm mb-4">{room.description}</p>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                                <div className="flex items-center gap-1">
                                    <Users className="h-4 w-4" />
                                    <span>{participantCounts[room.id] || 0} participants</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Clock className="h-4 w-4" />
                                    <span>Created {format(new Date(room.created_at), 'MMM d, yyyy')}</span>
                                </div>
                            </div>
                            <Button 
                                className="w-full" 
                                disabled={loading === room.id}
                                onClick={() => handleJoinRoom(room.id)}
                            >
                                {loading === room.id ? "Joining..." : "Join Room"}
                            </Button>
                        </CardContent>
                        <CardFooter>
                            <Button 
                                variant="outline" 
                                className="w-full"
                                disabled={loading === room.id}
                                onClick={() => handleLeaveRoom(room.id)}
                            >
                                Leave Room
                            </Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>
        </div>
    );
}
