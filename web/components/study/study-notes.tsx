import { useState, useEffect } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

interface StudyNotesProps {
    roomId: string;
}

export function StudyNotes({ roomId }: StudyNotesProps) {
    const [notes, setNotes] = useState('');
    const supabase = createSupabaseComponentClient();

    useEffect(() => {
        const channel = supabase
            .channel(`study_notes:${roomId}`)
            .on('broadcast', { event: 'note_update' }, ({ payload }) => {
                setNotes(payload.notes);
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [roomId, supabase]);

    const handleNotesChange = async (value: string) => {
        setNotes(value);
        await supabase.channel(`study_notes:${roomId}`).send({
            type: 'broadcast',
            event: 'note_update',
            payload: { notes: value }
        });
    };

    return (
        <div className="p-4 bg-card rounded-lg border">
            <h3 className="font-semibold mb-2">Shared Study Notes</h3>
            <Textarea
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Take notes collaboratively..."
                className="min-h-[200px]"
            />
        </div>
    );
}