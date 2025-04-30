import { useState, useEffect, useRef } from "react";
import { User } from "@supabase/supabase-js";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { format } from "date-fns";

interface Message {
    id: string;
    content: string;
    user_id: string;
    created_at: string;
    profiles: {
        full_name: string;
        avatar_url: string | null;
    };
}

interface StudyRoomChatProps {
    roomId: string;
    user: User;
}

export function StudyRoomChat({ roomId, user }: StudyRoomChatProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const supabase = createSupabaseComponentClient();

    const formatMessageWithUser = (message: Omit<Message, 'profiles'>, email: string | null) => ({
        id: message.id,
        content: message.content,
        user_id: message.user_id,
        created_at: message.created_at,
        profiles: {
            full_name: email?.split('@')[0] || 'Unknown User',
            avatar_url: null
        }
    });

    useEffect(() => {
        console.log("StudyRoomChat mounted with roomId:", roomId);

        const fetchMessages = async () => {
            const { data, error } = await supabase
                .from('study_room_messages')
                .select(`
                    id,
                    content,
                    user_id,
                    created_at,
                    room_id
                `)
                .eq('room_id', roomId)
                .order('created_at', { ascending: true });

            if (error) {
                console.error("Error fetching messages:", error);
                return;
            }

            if (data) {
                const userIds = [...new Set(data.map(m => m.user_id))];
                // Use rpc to get users instead of directly accessing auth.users
                const { data: userData, error: userError } = await supabase.rpc('get_users', {
                    user_ids: userIds
                });

                if (userError) {
                    console.error("Error fetching users:", userError);
                    return;
                }

                interface UserData {
                    id: string;
                    email: string | null;
                }
                
                const userMap: Map<string, string | null> = new Map(
                    (userData as UserData[] | null)?.map(u => [u.id, u.email]) || []
                );

                const formattedMessages = data.map(message => ({
                    id: message.id,
                    content: message.content,
                    user_id: message.user_id,
                    created_at: message.created_at,
                    profiles: {
                        full_name: (userMap.get(message.user_id) as string | undefined)?.split('@')[0] || 'Unknown User',
                        avatar_url: null
                    }
                }));

                console.log("Formatted messages:", formattedMessages);
                setMessages(formattedMessages);
                scrollToBottom();
            }
        };

        fetchMessages();

        const channel = supabase
            .channel(`study_room_messages:${roomId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'study_room_messages',
                    filter: `room_id=eq.${roomId}`
                },
                async (payload) => {
                    console.log("New message received:", payload);
                    // Only add the message if it wasn't sent by the current user
                    if (payload.new.user_id !== user.id) {
                        const { data: userData } = await supabase.rpc('get_user', {
                            user_id: payload.new.user_id
                        });

                        const newMessage = formatMessageWithUser(
                            payload.new as Omit<Message, "profiles">,
                            userData?.[0]?.email
                        );
                        setMessages(prev => [...prev, newMessage]);
                        scrollToBottom();
                    }
                }
            )
            .subscribe();

        return () => {
            console.log("Cleaning up subscription");
            supabase.removeChannel(channel);
        };
    }, [roomId, supabase, user.id]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('study_room_messages')
                .insert({
                    room_id: roomId,
                    user_id: user.id,
                    content: newMessage.trim()
                })
                .select()
                .single();

            if (error) throw error;

            // Add the new message immediately to the UI
            if (data) {
                const formattedMessage = formatMessageWithUser(data, user.email ?? null);
                setMessages(prev => [...prev, formattedMessage]);
                scrollToBottom();
            }
            
            setNewMessage("");
        } catch (error) {
            console.error("Failed to send message:", error);
            alert("Failed to send message");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                    <p className="text-center text-muted-foreground">
                        No messages yet. Start the conversation!
                    </p>
                ) : (
                    messages.map((message) => (
                        <div
                            key={message.id}
                            className={`flex items-start gap-3 ${
                                message.user_id === user.id ? "flex-row-reverse" : ""
                            }`}
                        >
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={message.profiles?.avatar_url || ""} />
                                <AvatarFallback>
                                    {message.profiles?.full_name?.[0] || "?"}
                                </AvatarFallback>
                            </Avatar>
                            <div
                                className={`rounded-lg p-3 max-w-[70%] ${
                                    message.user_id === user.id
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted"
                                }`}
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-sm font-medium">
                                        {message.profiles?.full_name || "Unknown User"}
                                    </span>
                                    <span className="text-xs opacity-50">
                                        {format(new Date(message.created_at), 'HH:mm')}
                                    </span>
                                </div>
                                <p className="text-sm">{message.content}</p>
                            </div>
                        </div>
                    ))
                )}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-4 border-t">
                <div className="flex gap-2">
                    <Input
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        disabled={loading}
                        className="flex-1"
                    />
                    <Button type="submit" disabled={loading}>
                        Send
                    </Button>
                </div>
            </form>
        </div>
    );
}