import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import ServerHeader from "@/components/server/server-header";
import { useQuery } from "@tanstack/react-query";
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
import { createCourseConnection } from "@/utils/supabase/queries/course_connections";
import { searchCourses } from "@/utils/supabase/queries/course";
import { ArrowLeft } from "lucide-react";

export type ServerPageProps = { user: User };

export default function ServerPage({ user }: ServerPageProps) {
  const router = useRouter();
  const { serverId } = router.query as {
    serverId: string;
  };
  const [filterQuery, setFilterQuery] = useState<string>("");
  const supabase = createSupabaseComponentClient();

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
      alert("Server details updated!");
    } catch (err) {
      console.error("Failed to update server:", err);
      alert("Failed to update server.");
    }
  };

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
        <div className=" mt-6 ml-6">
          <button
            onClick={() => router.push(`/${serverId}/home`)}
            className="flex items-center gap-2 text-muted-foreground hover:text-white transition"
          >
            <ArrowLeft className="w-10 h-10" />
          </button>
        </div>

        <div className="flex flex-col grow max-h-[calc(100vh-56px)] px-6 py-8 overflow-y-auto items-center bg-background">
          {/* Search Box */}
          <div className="w-full max-w-xl bg-muted/10 p-6 rounded-xl shadow-md mb-10">
            <h2 className="text-2xl font-semibold mb-4 text-center">
              Search Courses
            </h2>
            <div className="space-y-4">
              <input
                className="w-full p-3 rounded-md bg-muted text-white placeholder:text-muted-foreground border border-muted/30"
                placeholder="School name"
                value={search.school}
                onChange={(e) =>
                  setSearch({ ...search, school: e.target.value })
                }
              />
              <input
                className="w-full p-3 rounded-md bg-muted text-white placeholder:text-muted-foreground border border-muted/30"
                placeholder="Major"
                value={search.major}
                onChange={(e) =>
                  setSearch({ ...search, major: e.target.value })
                }
              />
              <input
                className="w-full p-3 rounded-md bg-muted text-white placeholder:text-muted-foreground border border-muted/30"
                placeholder="Section"
                value={search.section}
                onChange={(e) =>
                  setSearch({ ...search, section: e.target.value })
                }
              />
              <button
                onClick={handleSearch}
                className="w-full bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-md transition"
              >
                Search
              </button>
            </div>
          </div>

          {/* Search Results */}
          <div className="w-full max-w-xl mb-12">
            <h3 className="text-lg font-medium mb-2">Results</h3>
            {searchResults.length ? (
              <ul className="space-y-3">
                {searchResults.map((course) => (
                  <li
                    key={course.id}
                    className="flex justify-between items-center p-4 rounded-lg bg-muted/10 border border-muted"
                  >
                    <span className="text-white font-medium">
                      {course.major} – {course.section}
                    </span>
                    <button
                      onClick={() => handleAddCourse(course.id)}
                      className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-md text-sm"
                    >
                      Add
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted text-sm">No results yet.</p>
            )}
          </div>

          {/* Server Info Form */}
          <div className="w-full max-w-xl bg-muted/10 p-6 rounded-xl shadow-md">
            <h2 className="text-2xl font-semibold mb-4 text-center">
              Edit Server Info
            </h2>
            {/* You'll need to add handlers and state for this part */}
            <input
              className="w-full p-3 mb-4 rounded-md bg-muted text-white placeholder:text-muted-foreground border border-muted/30"
              placeholder="Server Name"
              value={server?.name ?? ""}
              onChange={(e) =>
                setServerDetails({ ...serverDetails, name: e.target.value })
              }
            />
            <input
              className="w-full p-3 mb-4 rounded-md bg-muted text-white placeholder:text-muted-foreground border border-muted/30"
              placeholder="School"
              value={server?.school ?? ""}
              onChange={(e) =>
                setServerDetails({ ...serverDetails, school: e.target.value })
              }
            />
            <textarea
              className="w-full p-3 mb-4 rounded-md bg-muted text-white placeholder:text-muted-foreground border border-muted/30"
              placeholder="Description"
              value={server?.description ?? ""}
              rows={4}
              onChange={(e) =>
                setServerDetails({
                  ...serverDetails,
                  description: e.target.value,
                })
              }
            />
            <button
              onClick={handleUpdateServer}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-md transition"
            >
              Save Changes
            </button>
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
