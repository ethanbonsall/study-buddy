/* eslint-disable @typescript-eslint/no-explicit-any */
import { GetServerSideProps } from "next";
import { useState, useEffect } from "react";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import {
  getProfessorAverageScore,
  getUserRatingForProfessor,
  upsertUserRating,
} from "@/utils/supabase/queries/rating";
import { getProfile } from "@/utils/supabase/queries/profile";
import { Star } from "lucide-react";
import { User } from "@supabase/supabase-js";
import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";

type ProfessorPageProps = {
  professor: {
    id: string;
    first_name: string;
    last_name: string;
    department: string;
    school: { name: string };
    courses: {
      id: string;
      major: string;
      section: string;
    }[];
  };
  averageScore: number | null;
  totalRatings: number;
  user: User;
};

export default function ProfessorPage({
  professor,
  averageScore,
  totalRatings,
  user,
}: ProfessorPageProps) {
  const supabase = createSupabaseComponentClient();

  const [userRating, setUserRating] = useState<number | null>(null);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [averageScoreState, setAverageScoreState] = useState<number | null>(
    averageScore
  );
  const [totalRatingsState, setTotalRatingsState] =
    useState<number>(totalRatings);

  useEffect(() => {
    const loadUserReview = async () => {
      if (!user) return;

      const rating = await getUserRatingForProfessor(user.id, professor.id);
      if (rating) {
        setUserRating(rating.rating);
        setComment(rating.comment ?? "");
      }

      const profile = await getProfile(supabase, user.id);
      setDisplayName(profile.display_name);
    };

    loadUserReview();
  }, [user, professor.id, supabase]);

  const handleStarClick = async (rating: number) => {
    if (!user) return;
    setLoading(true);

    await upsertUserRating(user.id, professor.id, rating, comment);
    setUserRating(rating);

    const updated = await getProfessorAverageScore(professor.id);
    setAverageScoreState(updated.average);
    setTotalRatingsState(updated.count);

    setLoading(false);
  };

  return (
    <div className="flex flex-row grow">
      <ServerChannelSidebar user={user} />

      <div className="max-w-4xl mx-auto p-8 space-y-8">
        <div>
          <h1 className="text-4xl font-bold">
            {professor.first_name} {professor.last_name}
          </h1>
          <p className="text-lg text-gray-300">
            Department: {professor.department}
          </p>
          <p className="text-lg text-gray-300">
            School: {professor.school.name}
          </p>
          <p className="text-lg text-gray-300">
            Rating:{" "}
            {averageScoreState !== null
              ? `${averageScoreState.toFixed(2)} (${totalRatingsState} ratings)`
              : "No ratings yet"}
          </p>
          {user && (
            <button
              onClick={() => setShowReview((prev) => !prev)}
              className="mt-4 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
            >
              {showReview ? "Cancel" : "Leave a Review"}
            </button>
          )}
        </div>

        {showReview && (
          <div className="space-y-4 bg-gray-900 p-6 rounded-lg">
            <h2 className="text-2xl font-semibold">
              {displayName ? `Review by ${displayName}` : "Your Review"}
            </h2>

            <div className="flex items-center space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  onClick={() => handleStarClick(star)}
                  onMouseEnter={() => setHoveredStar(star)}
                  onMouseLeave={() => setHoveredStar(null)}
                  className={`w-8 h-8 cursor-pointer ${
                    (hoveredStar ?? userRating ?? 0) >= star
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-500"
                  }`}
                />
              ))}
            </div>

            <textarea
              className="w-full p-3 border rounded bg-muted text-white"
              placeholder="Leave a comment (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />

            <button
              onClick={() => handleStarClick(hoveredStar || userRating || 0)}
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded"
              disabled={loading || (!userRating && !hoveredStar)}
            >
              Submit Review
            </button>
          </div>
        )}

        <div>
          <h2 className="text-2xl font-semibold">Courses Taught</h2>
          {professor.courses.length === 0 ? (
            <p className="text-gray-400">No courses listed.</p>
          ) : (
            <ul className="list-disc pl-6 mt-2 space-y-1">
              {professor.courses.map((course) => (
                <li key={course.id}>
                  {course.major} - Section {course.section}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const supabase = createSupabaseServerClient(ctx);
  const professorId = ctx.params?.professorId as string;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: professor, error } = await supabase
    .from("professor")
    .select(
      `
      id,
      first_name,
      last_name,
      department,
      school (
        name
      ),
      professor_course_connection (
        course (
          id,
          major,
          section
        )
      )
    `
    )
    .eq("id", professorId)
    .single();

  if (error || !professor) {
    return { notFound: true };
  }

  const courses = professor.professor_course_connection.map(
    (conn: any) => conn.course
  );

  const { average, count } = await getProfessorAverageScore(professorId);

  return {
    props: {
      professor: {
        ...professor,
        courses,
      },
      averageScore: average,
      totalRatings: count,
      user: user,
    },
  };
};
