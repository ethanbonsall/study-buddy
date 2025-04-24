import { useState } from "react";
import Link from "next/link";
import { searchProfessors } from "@/utils/supabase/queries/professor";
import { searchCourses } from "@/utils/supabase/queries/course";
import { searchSchools } from "@/utils/supabase/queries/school";

export default function SearchAcademicsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<
    "all" | "professor" | "course" | "school"
  >("all");

  const [professors, setProfessors] = useState<
    { id: string; first_name: string; last_name: string; department: string }[]
  >([]);
  const [courses, setCourses] = useState<
    {
      id: string;
      major: string;
      section: string;
      professor_course_connection: {
        professor: { first_name: string; last_name: string; id: string }[];
      }[];
    }[]
  >([]);
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);

  const handleSearch = async () => {
    try {
      if (category === "professor" || category === "all") {
        setProfessors(await searchProfessors(query));
      } else {
        setProfessors([]);
      }

      if (category === "course" || category === "all") {
        setCourses(await searchCourses({ major: query }));
      } else {
        setCourses([]);
      }

      if (category === "school" || category === "all") {
        setSchools(await searchSchools(query));
      } else {
        setSchools([]);
      }
    } catch (err) {
      console.error("Search failed:", err);
      alert("Failed to search.");
    }
  };

  return (
    <div className="relative p-8 max-w-full mx-96 space-y-10 text-lg">
      {/* Top right create panel */}
      <div className="fixed top-6 right-6 z-50 bg-muted text-white rounded-xl p-6 space-y-4 w-72 shadow-xl text-lg">
        <p className="font-bold text-xl">
          Can&apos;t find what you&apos;re looking for?
        </p>
        <div className="flex flex-col gap-3">
          <Link
            href="/rating/create/professor"
            className="bg-gray-800 hover:bg-gray-700 px-6 py-3 rounded text-white text-base text-center"
          >
            Create Professor
          </Link>
          <Link
            href="/rating/create/class"
            className="bg-gray-800 hover:bg-gray-700 px-6 py-3 rounded text-white text-base text-center"
          >
            Create Class
          </Link>
          <Link
            href="/rating/create/school"
            className="bg-gray-800 hover:bg-gray-700 px-6 py-3 rounded text-white text-base text-center"
          >
            Create School
          </Link>
        </div>
      </div>

      <h1 className="text-5xl font-extrabold text-center">Search Academics</h1>

      {/* Search controls */}
      <div className="flex items-center justify-items-center justify-center gap-4">
        <input
          className="flex-grow p-4 text-lg rounded border bg-muted max-w-3xl text-white placeholder:text-muted-foreground"
          placeholder="Search by name, department, or major"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          value={category}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onChange={(e) => setCategory(e.target.value as any)}
          className="p-4 text-lg rounded border bg-muted text-white"
        >
          <option value="all">All</option>
          <option value="professor">Professors</option>
          <option value="course">Courses</option>
          <option value="school">Schools</option>
        </select>
        <button
          onClick={handleSearch}
          className="bg-gray-800 hover:bg-gray-700 text-white px-6 py-3 rounded text-lg"
        >
          Search
        </button>
      </div>

      {/* Results */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {professors.length > 0 && (
          <div>
            <h2 className="font-bold text-2xl mb-4">Professors</h2>
            <ul className="space-y-3">
              {professors.map((p) => (
                <li key={p.id} className="p-4 bg-muted rounded text-white">
                  {p.first_name} {p.last_name} — {p.department}
                </li>
              ))}
            </ul>
          </div>
        )}

        {courses.length > 0 && (
          <div>
            <h2 className="font-bold text-2xl mb-4">Courses</h2>
            <ul className="space-y-3">
              {courses.map((c) => (
                <li key={c.id} className="p-4 bg-muted rounded text-white">
                  {c.major} - Section {c.section}
                </li>
              ))}
            </ul>
          </div>
        )}

        {schools.length > 0 && (
          <div>
            <h2 className="font-bold text-2xl mb-4">Schools</h2>
            <ul className="space-y-3">
              {schools.map((s) => (
                <li key={s.id} className="p-4 bg-muted rounded text-white">
                  {s.name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
