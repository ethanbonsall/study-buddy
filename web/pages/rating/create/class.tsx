import { useState } from "react";
import { createSchool } from "@/utils/supabase/queries/school";
import { createProfessor } from "@/utils/supabase/queries/professor";
import { createCourse } from "@/utils/supabase/queries/course";
import { createCourseConnection } from "@/utils/supabase/queries/course_professor_connection";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ManageAcademicsPage() {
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
        school_id: school.id,
      });

      const course = await createCourse({
        ...courseInfo,
        school_id: school.id,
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
      <input
        className="p-2 border rounded w-full"
        type="number"
        placeholder="Score"
        value={professorInfo.score}
        onChange={(e) =>
          setProfessorInfo({ ...professorInfo, score: Number(e.target.value) })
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
  );
}
