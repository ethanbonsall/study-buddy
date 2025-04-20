import { NavUser } from "@/components/sidebar/nav-user";
import PomodoroTimer from "@/components/study/pomodoro-timer"; // Update the path to the correct location
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { User } from "@supabase/supabase-js";
import { GetServerSidePropsContext } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type StudySessionPageProps = {
  user: User;
};

export default function StudySessionPage({ user }: StudySessionPageProps) {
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
                />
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