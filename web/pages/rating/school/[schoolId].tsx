import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { User } from "@supabase/supabase-js";
import { GetServerSidePropsContext } from "next";

type Course = {
  id: string;
  major: string;
  section: string;
};

type Professor = {
  id: string;
  first_name: string;
  last_name: string;
  department: string;
};
export type NotePageProps = { user: User };

export default function SchoolPage({ user }: NotePageProps) {
  const { query } = useRouter();
  const schoolId = query.schoolId as string;

  const [schoolName, setSchoolName] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);

  useEffect(() => {
    if (!schoolId) return;
    const supabase = createSupabaseComponentClient();

    const fetchSchoolData = async () => {
      const [{ data: school }, { data: courses }, { data: professors }] =
        await Promise.all([
          supabase.from("school").select("name").eq("id", schoolId).single(),
          supabase
            .from("course")
            .select("id, major, section")
            .eq("school_id", schoolId),
          supabase
            .from("professor")
            .select("id, first_name, last_name, department")
            .eq("school_id", schoolId),
        ]);

      if (school) setSchoolName(school.name);
      if (courses) setCourses(courses);
      if (professors) setProfessors(professors);
    };

    fetchSchoolData();
  }, [schoolId]);

  return (
    <div className="flex flex-row grow">
      <ServerChannelSidebar user={user} />
      <div className="max-w-6xl mx-auto p-8 text-white space-y-12">
        <h1 className="text-4xl font-bold">
          {schoolName ? `${schoolName} Overview` : "Loading..."}
        </h1>

        {/* Courses Section */}
        <section>
          <h2 className="text-2xl font-semibold mb-4">Courses</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <Link key={course.id} href={`/rating/class/${course.id}`}>
                <div className="p-6 bg-muted rounded-xl shadow hover:bg-gray-700 cursor-pointer">
                  <h3 className="text-xl font-medium">{course.major}</h3>
                  <p className="text-sm text-muted-foreground">
                    Section {course.section}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Professors Section */}
        <section>
          <h2 className="text-2xl font-semibold mb-4">Professors</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {professors.map((professor) => (
              <Link
                key={professor.id}
                href={`/rating/professor/${professor.id}`}
              >
                <div className="p-6 bg-muted rounded-xl shadow hover:bg-gray-700 cursor-pointer">
                  <h3 className="text-xl font-medium">
                    {professor.first_name} {professor.last_name}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {professor.department}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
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
