import { NavUser } from "@/components/sidebar/nav-user";
import PomodoroTimer from "@/components/study/pomodoro-timer"; // Update the path to the correct location
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { User } from "@supabase/supabase-js";
import { GetServerSidePropsContext } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useState, useEffect } from 'react';
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

type StudySessionPageProps = {
  user: User;
};

export default function StudySessionPage({ user }: StudySessionPageProps) {
  const supabase = createSupabaseComponentClient();
  const [notes, setNotes] = useState('');
  const [savedStatus, setSavedStatus] = useState('');
  
  // Add debounced auto-save
  useEffect(() => {
    const saveTimer = setTimeout(async () => {
      if (notes.trim()) {
        try {
          const { error } = await supabase
            .from('notes')
            .upsert({ 
              user_id: user.id,
              content: notes,
              updated_at: new Date().toISOString()
            }, {
              onConflict: 'user_id'
            });

          if (error) {
            throw error;
          }
          
          setSavedStatus('Saved ✓');
          setTimeout(() => setSavedStatus(''), 2000);
        } catch (error) {
          console.error('Error saving notes:', error);
          setSavedStatus('Failed to save ✗');
        }
      }
    }, 1000);

    return () => clearTimeout(saveTimer);
  }, [notes, user.id, supabase]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto p-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">StudyHub</h1>
          <NavUser user={user} />
        </div>
      </header>
      
      <main className="container mx-auto p-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Study Session</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Focus Timer</CardTitle>
                <CardDescription>
                  Use the Pomodoro Technique to stay focused and productive
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PomodoroTimer />
              </CardContent>
            </Card>
          </div>
          
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Study Notes</CardTitle>
                <CardDescription>
                  Quick notes for your study session
                </CardDescription>
              </CardHeader>
              <CardContent>
                <textarea 
                  className="w-full h-64 p-4 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Take notes here..."
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    setSavedStatus('Saving...');
                  }}
                />
                <span className={`text-xs ${
                  savedStatus.includes('Failed') ? 'text-red-500' : 'text-gray-400'
                } mt-1`}>
                  {savedStatus}
                </span>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

// Server-side authentication check
export async function getServerSideProps(context: GetServerSidePropsContext) {
  const supabase = createSupabaseServerClient(context);
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  return {
    props: {
      user: userData.user,
    },
  };
}