import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import ServerHeader from "@/components/server/server-header";
import { useQuery } from "@tanstack/react-query";
import { getServer, getServerMembers } from "@/utils/supabase/queries/server";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { getNotes } from "@/utils/supabase/queries/note";
import { getChannels } from "@/utils/supabase/queries/channel";
import { ServerUserSidebar } from "@/components/server/server-user-sidebar";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { GetServerSidePropsContext } from "next";
import { getCoursesForServer } from "@/utils/supabase/queries/course_connections";
import { Moon, Settings, Sun } from "lucide-react";

export type ServerPageProps = { user: User };

export default function ServerPage({ user }: ServerPageProps) {
  const router = useRouter();
  const { serverId } = router.query as {
    serverId: string;
  };
  const [filterQuery, setFilterQuery] = useState<string>("");
  const supabase = createSupabaseComponentClient();
  // Dark mode state
  const [darkMode, setDarkMode] = useState<boolean>(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [connectedCourses, setConnectedCourses] = useState<any[]>([]);

  // Initialize dark mode on component mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedMode = localStorage.getItem('darkMode');
      if (savedMode !== null) {
        setDarkMode(savedMode === 'true');
      } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setDarkMode(prefersDark);
      }
      
      applyDarkMode(savedMode === 'true' || 
        (savedMode === null && window.matchMedia('(prefers-color-scheme: dark)').matches));
    }
  }, []);

  // Toggle dark mode function
  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('darkMode', String(newMode));
    applyDarkMode(newMode);
  };

  // Apply dark mode to document - uses the .dark class
  const applyDarkMode = (isDark: boolean) => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  useEffect(() => {
    const fetchConnectedCourses = async () => {
      if (!serverId) return;
      try {
        const courses = await getCoursesForServer(serverId);
        setConnectedCourses(courses);
      } catch (err) {
        console.error("Failed to fetch connected courses:", err);
      }
    };
    fetchConnectedCourses();
  }, [serverId]);

  const { data: server } = useQuery({
    queryKey: ["server", serverId],
    queryFn: () => getServer(supabase, serverId as string),
    enabled: !!serverId,
  });
  const { data: members } = useQuery({
    queryKey: ["members", serverId],
    queryFn: () => getServerMembers(supabase, serverId as string),
    enabled: !!serverId,
  });
  const { data: notes } = useQuery({
    queryKey: ["note", serverId],
    queryFn: () => getNotes(supabase, serverId as string),
    enabled: !!serverId,
  });
  const { data: channels } = useQuery({
    queryKey: ["channels", serverId],
    queryFn: () => getChannels(supabase, serverId as string),
    enabled: !!serverId,
  });
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const hasSubscribedPresence = useRef<boolean>(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const presenceRef = useRef<any>(null);

  useEffect(() => {
    if (!serverId || !user.id || !user || hasSubscribedPresence.current) return;
    hasSubscribedPresence.current = true;

    const pchan = supabase.channel(`presence-${serverId}`, {
      config: { presence: { key: user.id } },
    });

    pchan
      .on("presence", { event: "sync" }, () =>
        setOnlineUsers(Object.keys(pchan.presenceState()))
      )
      .on("presence", { event: "join" }, ({ key }) =>
        setOnlineUsers((prev) => [...prev, key])
      )
      .on("presence", { event: "leave" }, ({ key }) =>
        setOnlineUsers((prev) => prev.filter((id) => id !== key))
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") pchan.track({ user_id: user.id });
      });

    presenceRef.current = pchan;
    return () => {
      hasSubscribedPresence.current = false;
      if (presenceRef.current) {
        supabase.removeChannel(presenceRef.current);
        presenceRef.current = null;
      }
    };
  }, [supabase, serverId, user.id, user]);

  return (
    <div className="flex flex-col w-full h-screen max-h-screen overflow-hidden">
      <ServerHeader
        user={user}
        filterQuery={filterQuery}
        setFilterQuery={setFilterQuery}
        selectedServer={server ?? undefined}
      />

      <div className="flex flex-row grow">
        {/* Channel sidebar */}
        <ServerChannelSidebar user={user} channels={channels} notes={notes} />

        <div className="flex flex-col grow max-h-[calc(100vh-56px)] px-10 py-6 overflow-y-auto">
          <div className="flex justify-between items-start mb-10">
            {/* Server Details */}
            <div className="space-y-4">
              {server?.name && (
                <h1 className="text-6xl font-extrabold leading-tight tracking-tight">
                  {server.name}
                </h1>
              )}
              {server?.school && (
                <h2 className="text-3xl font-semibold text-muted-foreground">
                  {server.school}
                </h2>
              )}
              {server?.description && (
                <p className="text-xl text-muted-foreground max-w-4xl whitespace-pre-wrap leading-relaxed">
                  {server.description}
                </p>
              )}
            </div>

            {/* Settings and Dark Mode Buttons */}
            <div className="flex space-x-2">
              <button
                onClick={toggleDarkMode}
                className="p-3 rounded-full bg-secondary/50 hover:bg-secondary transition"
                title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {darkMode ? (
                  <Sun className="w-8 h-8 text-primary" />
                ) : (
                  <Moon className="w-8 h-8 text-primary" />
                )}
              </button>
              <button
                onClick={() => router.push(`/${serverId}/home/settings`)}
                className="p-3 rounded-full hover:bg-muted/40 transition"
                title="Server Settings"
              >
                <Settings className="w-8 h-8" />
              </button>
            </div>
          </div>

          {/* Connected Courses Section */}
          <div className="flex justify-center mt-10">
            <div className="w-full max-w-3xl text-center">
              <h3 className="text-2xl font-semibold mb-6">Connected Classes</h3>
              {connectedCourses.length ? (
                <ul className="space-y-4">
                  {connectedCourses.map((course) => (
                    <li
                      key={course.id}
                      className="p-5 border rounded-xl text-xl font-semibold bg-muted/10 shadow-sm"
                    >
                      {course.major} – Section {course.section}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-lg text-muted-foreground">
                  No courses connected yet.
                </p>
              )}
            </div>
          </div>
        </div>

        <ServerUserSidebar
          server={server ?? undefined}
          serverMembers={members ?? []}
          onlineUserIds={onlineUsers}
          userId={user.id}
          className="overflow-visible"
        />
      </div>
    </div>
  );
}
export async function getServerSideProps(context: GetServerSidePropsContext) {
  const supabase = createSupabaseServerClient(context);
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData?.user) {
    return { redirect: { destination: "/login", permanent: false } };
  }
  return { props: { user: userData.user } };
}