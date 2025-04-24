import { useState } from "react";
import { createSchool } from "@/utils/supabase/queries/school";
import { createProfessor } from "@/utils/supabase/queries/professor";
import { createCourse } from "@/utils/supabase/queries/course";
import { createCourseConnection } from "@/utils/supabase/queries/course_professor_connection";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
  const [courseInfo, setCourseInfo] = useState({
    major: "",
    section: "",
  });

  const handleCreateAll = async () => {
    try {
      const school = await createSchool({ name: schoolName });

      const professor = await createProfessor({
        ...professorInfo,
        school_id: school,
      });

      const course = await createCourse({
        ...courseInfo,
        school_id: school,
      });

      await createCourseConnection({
        professor_id: professor.id,
        course_id: course.id,
      });

      alert("All entries created and connected successfully!");
    } catch (err) {
      console.error("Creation error:", err);
      alert("Something went wrong.");
    }
  };

  return (
    <div className="flex flex-row grow">
      <ServerChannelSidebar user={user} />
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        <Link
          href="/rating"
          className=" top-4 left-4 flex items-center space-x-2"
        >
          <ArrowLeft className="w-10 h-10" />
        </Link>
        <h1 className="text-2xl font-bold">Create Class</h1>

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

        <h2 className="text-xl font-semibold">Course Info</h2>
        <input
          className="p-2 border rounded w-full"
          placeholder="Major"
          value={courseInfo.major}
          onChange={(e) =>
            setCourseInfo({ ...courseInfo, major: e.target.value })
          }
        />
        <input
          className="p-2 border rounded w-full"
          placeholder="Section"
          value={courseInfo.section}
          onChange={(e) =>
            setCourseInfo({ ...courseInfo, section: e.target.value })
          }
        />

        <button
          onClick={handleCreateAll}
          className="bg-gray-600 text-white px-4 py-2 rounded"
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
