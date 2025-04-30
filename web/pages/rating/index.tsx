import { useState } from "react";
import Link from "next/link";
import { searchProfessors } from "@/utils/supabase/queries/professor";
import { searchCourses } from "@/utils/supabase/queries/course";
import { searchSchools } from "@/utils/supabase/queries/school";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { GetServerSidePropsContext } from "next";
import { User } from "@supabase/supabase-js";
import { ChevronDown, ChevronUp } from "lucide-react";
export type NotePageProps = { user: User };

export default function SearchAcademicsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<
    "all" | "professor" | "course" | "school"
  >("all");
  const [isOpen, setIsOpen] = useState(true);

  const [professors, setProfessors] = useState<
    { id: string; first_name: string; last_name: string; department: string }[]
  >([]);
  const [courses, setCourses] = useState<
    {
      id: string;
      major: string;
      section: string;
      school: { id: string; name: string };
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
        setCourses(
          (await searchCourses({ major: query })).map((course) => ({
            ...course,
            school: Array.isArray(course.school)
              ? course.school[0]
              : course.school,
          }))
        );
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
    <div className="min-h-screen bg-background">
      <main className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-primary">Search Academics</h1>
        </div>

        {/* Search controls - moved up and simplified structure */}
        <div className="flex gap-4 mb-6 max-w-3xl">
          <input
            className="flex-grow p-4 text-lg rounded border bg-muted placeholder:text-muted-foreground"
            placeholder="Search by name, department, or major"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            value={category}
            onChange={(e) =>
              setCategory(
                e.target.value as "all" | "professor" | "course" | "school"
              )
            }
            className="p-4 text-lg rounded border bg-muted"
          >
            <option value="all">All</option>
            <option value="professor">Professors</option>
            <option value="course">Courses</option>
            <option value="school">Schools</option>
          </select>
          <button
            onClick={handleSearch}
            className="bg-secondary hover:bg-primary px-6 py-3 rounded text-lg"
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
                  <li key={p.id} className="p-4 bg-muted rounded">
                    <Link href={`/rating/professor/${p.id}`}>
                      <span className="hover:text-gray-350 cursor-pointer">
                        {p.first_name} {p.last_name}
                      </span>
                    </Link>{" "}
                    — {p.department}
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
                  <li key={c.id} className="p-4 bg-muted rounded\">
                    <div className="text-sm text-muted-foreground mb-1">
                      <Link href={`/rating/school/${c.school?.id}`}>
                        <span className="underline hover:text-gray-300 cursor-pointer">
                          {c.school?.name || "Unknown School"}
                        </span>
                      </Link>
                    </div>
                    <Link href={`/rating/class/${c.id}`}>
                      <span className="underline hover:text-gray-300 cursor-pointer text-lg">
                        {c.major} - Section {c.section}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {schools.length > 0 && (
            <div>
              <h2 className="font-bold text-2xl mb-4 z-10">Schools</h2>
              <ul className="space-y-3">
                {schools.map((s) => (
                  <li key={s.id} className="p-4 bg-muted rounded">
                    <Link href={`/rating/school/${s.id}`}>
                      <span className="underline hover:text-gray-300 cursor-pointer">
                        {s.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div
          className={`fixed top-6 right-6 z-50 bg-muted rounded-xl p-6 w-72 shadow-xl text-lg transition-all duration-300 ${
            isOpen ? "space-y-4" : "p-3"
          }`}
        >
          <div className="flex justify-end">
            <button
              onClick={() => setIsOpen((prev) => !prev)}
              className="text-text text-xl font-semibold transition"
            >
              <div className="flex flex-row">
                Can&apos;t find what you&apos;re looking for?
                {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </div>
            </button>
          </div>
          <div
            className={`overflow-hidden transition-all duration-300 ${
              isOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
            }`}
          >
            <div className="flex flex-col gap-3 mt-3">
              <Link
                href="/rating/create/professor"
                className="bg-primary hover:text-gray-300 px-6 py-3 rounded text-base text-center"
              >
                Create Professor
              </Link>
              <Link
                href="/rating/create/class"
                className="bg-primary hover:text-gray-300 px-6 py-3 rounded text-base text-center"
              >
                Create Class
              </Link>
              <Link
                href="/rating/create/school"
                className="bg-primary hover:text-gray-300 px-6 py-3 rounded text-base text-center"
              >
                Create School
              </Link>
            </div>
          </div>
        </div>
      </main>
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
