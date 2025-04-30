import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import ServerHeader from "@/components/server/server-header";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getServer,
  getServerMembers,
  updateServerDetails,
} from "@/utils/supabase/queries/server";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { getNotes } from "@/utils/supabase/queries/note";
import { getChannels } from "@/utils/supabase/queries/channel";
import { ServerUserSidebar } from "@/components/server/server-user-sidebar";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { GetServerSidePropsContext } from "next";
import {
  createCourseConnection,
  getCoursesForServer,
} from "@/utils/supabase/queries/course_connections";
import { Moon, Settings, Sun } from "lucide-react";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";

import { searchCourses } from "@/utils/supabase/queries/course";

export type ServerPageProps = { user: User };

export default function ServerPage({ user }: ServerPageProps) {
  const router = useRouter();
  const { serverId } = router.query as {
    serverId: string;
  };

  const [search, setSearch] = useState({
    school: "",
    professor: "",
    major: "",
    section: "",
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const handleSearch = async () => {
    try {
      const results = await searchCourses(search);
      setSearchResults(results);
    } catch (err) {
      console.error("Search failed:", err);
    }
  };

  const handleAddCourse = async (courseId: string) => {
    if (!serverId) return;
    try {
      await createCourseConnection({
        server_id: serverId,
        course_id: courseId,
      });
      alert("Course added to server!");
    } catch (err) {
      console.error("Failed to connect course:", err);
    }
  };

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

  const [serverDetails, setServerDetails] = useState({
    name: "",
    school: "",
    description: "",
  });

  useEffect(() => {
    if (server) {
      setServerDetails({
        name: server.name ?? "",
        school: server.school ?? "",
        description: server.description ?? "",
      });
    }
  }, [server]);

  const handleUpdateServer = async () => {
    if (!serverId) return;
    try {
      await updateServerDetails(supabase, serverId, {
        name: serverDetails.name,
        school: serverDetails.school,
        description: serverDetails.description,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      queryClient.setQueryData(["server", serverId], (old: any) => ({
        ...old,
        name: serverDetails.name,
        school: serverDetails.school,
        description: serverDetails.description,
      }));
      alert("Server details updated!");
    } catch (err) {
      console.error("Failed to update server:", err);
      alert("Failed to update server.");
    }
  };

  const [filterQuery, setFilterQuery] = useState<string>("");
  const queryClient = useQueryClient();
  const supabase = createSupabaseComponentClient();
  // Dark mode state
  const [darkMode, setDarkMode] = useState<boolean>(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [connectedCourses, setConnectedCourses] = useState<any[]>([]);

  // Initialize dark mode on component mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedMode = localStorage.getItem("darkMode");
      if (savedMode !== null) {
        setDarkMode(savedMode === "true");
      } else {
        const prefersDark = window.matchMedia(
          "(prefers-color-scheme: dark)"
        ).matches;
        setDarkMode(prefersDark);
      }

      applyDarkMode(
        savedMode === "true" ||
          (savedMode === null &&
            window.matchMedia("(prefers-color-scheme: dark)").matches)
      );
    }
  }, []);

  // Toggle dark mode function
  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem("darkMode", String(newMode));
    applyDarkMode(newMode);
  };

  // Apply dark mode to document - uses the .dark class
  const applyDarkMode = (isDark: boolean) => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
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

            <div className="flex space-x-2">
              <button
                onClick={toggleDarkMode}
                className="p-3 rounded-full bg-secondary/50 hover:bg-secondary transition"
                title={
                  darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"
                }
              >
                {darkMode ? (
                  <Sun className="w-8 h-8 text-primary" />
                ) : (
                  <Moon className="w-8 h-8 text-primary" />
                )}
              </button>

              <Sheet>
                <SheetTrigger asChild>
                  <button className="bg-secondary/50 hover:bg-secondary text-text px-6 py-3 rounded-full shadow-lg">
                    <Settings></Settings>
                  </button>
                </SheetTrigger>

                <SheetContent
                  side="right"
                  className="w-full max-w-md overflow-auto"
                >
                  <SheetHeader>
                    <SheetTitle>Edit Server Info</SheetTitle>
                    <SheetDescription>
                      Update server details and manage course connections.
                    </SheetDescription>
                  </SheetHeader>

                  <div className="mt-6 space-y-6">
                    {/* Edit Server Info */}
                    <div className="space-y-4">
                      <input
                        className="w-full p-3 rounded-md bg-muted text-text placeholder:text-muted-foreground border border-muted/30"
                        placeholder="Server Name"
                        value={serverDetails.name}
                        onChange={(e) =>
                          setServerDetails({
                            ...serverDetails,
                            name: e.target.value,
                          })
                        }
                      />
                      <input
                        className="w-full p-3 rounded-md bg-muted text-text placeholder:text-muted-foreground border border-muted/30"
                        placeholder="School"
                        value={serverDetails.school}
                        onChange={(e) =>
                          setServerDetails({
                            ...serverDetails,
                            school: e.target.value,
                          })
                        }
                      />
                      <textarea
                        className="w-full p-3 rounded-md bg-muted text-text placeholder:text-muted-foreground border border-muted/30"
                        placeholder="Description"
                        rows={3}
                        value={serverDetails.description}
                        onChange={(e) =>
                          setServerDetails({
                            ...serverDetails,
                            description: e.target.value,
                          })
                        }
                      />
                      <button
                        onClick={handleUpdateServer}
                        className="w-full bg-primary/70 hover:bg-primary text-text py-3 rounded-md"
                      >
                        Save Server Info
                      </button>
                    </div>

                    <hr className="border-muted/30" />

                    {/* Course Search */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold">
                        Search & Add Courses
                      </h3>
                      <input
                        className="w-full p-3 rounded-md bg-muted text-text placeholder:text-muted-foreground border border-muted/30"
                        placeholder="School name"
                        value={search.school}
                        onChange={(e) =>
                          setSearch({ ...search, school: e.target.value })
                        }
                      />
                      <input
                        className="w-full p-3 rounded-md bg-muted text-text placeholder:text-muted-foreground border border-muted/30"
                        placeholder="Major"
                        value={search.major}
                        onChange={(e) =>
                          setSearch({ ...search, major: e.target.value })
                        }
                      />
                      <input
                        className="w-full p-3 rounded-md bg-muted text-text placeholder:text-muted-foreground border border-muted/30"
                        placeholder="Section"
                        value={search.section}
                        onChange={(e) =>
                          setSearch({ ...search, section: e.target.value })
                        }
                      />
                      <button
                        onClick={handleSearch}
                        className="w-full bg-primary/70 hover:bg-primary text-text py-3 rounded-md"
                      >
                        Search
                      </button>

                      {/* Course Results */}
                      {searchResults.length > 0 && (
                        <ul className="space-y-3">
                          {searchResults.map((course) => (
                            <li
                              key={course.id}
                              className="flex justify-between items-center p-3 rounded-md bg-muted/10 border border-muted"
                            >
                              <span className="text-text">
                                {course.major} {course.section}
                              </span>
                              <button
                                onClick={() => handleAddCourse(course.id)}
                                className="bg-primary text-text px-4 py-2 rounded-md text-sm"
                              >
                                Add
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <SheetClose asChild>
                    <button className="w-full mt-6 bg-primary/70 hover:bg-primary text-text py-3 rounded-md">
                      Close Settings
                    </button>
                  </SheetClose>
                </SheetContent>
              </Sheet>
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
                      {course.major} {course.section}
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
