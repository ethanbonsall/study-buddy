import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createSchool } from "@/utils/supabase/queries/school";
import { createProfessor } from "@/utils/supabase/queries/professor";
import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { User } from "@supabase/supabase-js";
import { GetServerSidePropsContext } from "next";
export type NotePageProps = { user: User };

export default function ManageAcademicsPage({ user }: NotePageProps) {
  const [schoolName, setSchoolName] = useState("");
  const [professorInfo, setProfessorInfo] = useState({
    first_name: "",
    last_name: "",
    department: "",
    score: 0,
  });

  const handleCreateAll = async () => {
    try {
      const school = await createSchool({ name: schoolName });

      await createProfessor({
        ...professorInfo,
        school_id: school,
      });
      console.log("Created school:", school);

      alert("All entries created and connected successfully!");
    } catch (err) {
      console.error("Creation error:", err);
      alert("Something went wrong.");
    }
  };

  return (
    <div className="flex flex-row grow">
      <ServerChannelSidebar user={user} />
      <div className="relative p-6 max-w-2xl mx-auto space-y-4">
        <Link
          href="/rating"
          className=" top-4 left-4 flex items-center space-x-2"
        >
          <ArrowLeft className="w-10 h-10" />
        </Link>

        <h1 className="text-2xl font-bold">Create Professor</h1>

        <input
          className="p-2 border rounded w-full"
          placeholder="School Name"
          value={schoolName}
          onChange={(e) => setSchoolName(e.target.value)}
        />

        <h2 className="text-xl font-semibold">Professor Info</h2>
        <input
          className="p-2 border rounded w-full"
          placeholder="First Name"
          value={professorInfo.first_name}
          onChange={(e) =>
            setProfessorInfo({ ...professorInfo, first_name: e.target.value })
          }
        />
        <input
          className="p-2 border rounded w-full"
          placeholder="Last Name"
          value={professorInfo.last_name}
          onChange={(e) =>
            setProfessorInfo({ ...professorInfo, last_name: e.target.value })
          }
        />
        <input
          className="p-2 border rounded w-full"
          placeholder="Department"
          value={professorInfo.department}
          onChange={(e) =>
            setProfessorInfo({ ...professorInfo, department: e.target.value })
          }
        />

        <button
          onClick={handleCreateAll}
          className="bg-primary hover:text-gray-300 px-4 py-2 rounded"
        >
          Create All
        </button>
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
