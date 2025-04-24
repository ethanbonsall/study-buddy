import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import { GetServerSidePropsContext } from "next";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { User } from "@supabase/supabase-js";
import { getProfessorAverageScore } from "@/utils/supabase/queries/rating";

type Professor = {
  id: string;
  first_name: string;
  last_name: string;
  department: string;
  rating: number | null;
};

type Course = {
  id: string;
  major: string;
  section: string;
  professor_course_connection: {
    professor: Professor;
  }[];
};

export type NotePageProps = { user: User };
export default function ClassPage({ user }: NotePageProps) {
  const { query } = useRouter();
  const courseId = query.courseId as string;

  const [course, setCourse] = useState<Course | null>(null);

  useEffect(() => {
    if (!courseId) return;

    const fetchCourse = async () => {
      const supabase = createSupabaseComponentClient();

      const { data, error } = await supabase
        .from("course")
        .select(
          `id, major, section, professor_course_connection (
            professor (
              id, first_name, last_name, department
            )
          )`
        )
        .eq("id", courseId)
        .single();

      if (error) {
        console.error("Failed to fetch course:", error);
        return;
      }

      const enrichedConnections = await Promise.all(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data.professor_course_connection.map(async (connection: any) => {
          const professor = connection.professor;
          const { average } = await getProfessorAverageScore(professor.id);
          return {
            professor: {
              ...professor,
              rating: average,
            },
          };
        })
      );

      setCourse({
        id: data.id,
        major: data.major,
        section: data.section,
        professor_course_connection: enrichedConnections,
      });
    };

    fetchCourse();
  }, [courseId]);

  if (!course) {
    return <div className="p-8 text-white text-xl">Loading...</div>;
  }

  return (
    <div className="flex flex-row grow">
      <ServerChannelSidebar user={user} />
      <div className="max-w-5xl mx-auto p-8 text-white space-y-12">
        <h1 className="text-4xl font-bold">
          {course.major} - Section {course.section}
        </h1>

        <section>
          <h2 className="text-2xl font-semibold mb-4">Professors</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {course.professor_course_connection.map(({ professor }) => (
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
                  <p className="mt-2 text-lg font-semibold">
                    Rating:{" "}
                    {professor.rating !== null
                      ? professor.rating.toFixed(1)
                      : "N/A"}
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
