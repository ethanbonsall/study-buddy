"use client";

import { useEffect, useState } from "react";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

interface Course {
  id: string;
  major: string;
  section: string;
}

interface Props {
  userId: string | null;
  onCreate?: () => void;
}

export default function CreateSessionForm({ userId, onCreate }: Props) {
  const supabase = createSupabaseComponentClient();
  const [title, setTitle] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [time, setTime] = useState("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    const fetchCourses = async () => {
      const { data } = await supabase.from("course").select("*");
      if (data) setCourses(data);
    };

    fetchCourses();
  }, [supabase]);

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!title.trim()) {
      newErrors.title = "Title is required";
    }

    const selectedTime = new Date(time);
    if (selectedTime < new Date()) {
      newErrors.time = "Cannot schedule sessions in the past";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!userId || !selectedCourseId || !time) return;

    const { error } = await supabase.from("session").insert({
      title,
      course_id: selectedCourseId,
      time: new Date(time).toISOString(),
      owner: userId,
    });

    if (error) {
      console.error("Supabase insert failed:", error.message);
    } else {
      if (onCreate) onCreate();
      setTitle("");
      setTime("");
      setSelectedCourseId("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Study Title</label>
        <input
          className={`border px-3 py-2 w-full rounded ${
            errors.title ? "border-red-500" : ""
          }`}
          placeholder="Study Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        {errors.title && (
          <span className="text-red-500 text-xs mt-1">{errors.title}</span>
        )}
      </div>
      <div>
        <label htmlFor="course" className="block text-sm font-medium mb-1">
          Course
        </label>
        <select
          id="course"
          className="border px-3 py-2 w-full rounded"
          value={selectedCourseId}
          onChange={(e) => setSelectedCourseId(e.target.value)}
          required
        >
          <option value="">Select a course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.major} {course.section}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2 mb-4">
        <label htmlFor="time" className="text-text">
          Select Time
        </label>
        <input
          id="time"
          type="datetime-local"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          required
          className="border px-3 py-2 w-full rounded"
          style={{
            colorScheme: "light",
          }}
        />
      </div>
      <button
        type="submit"
        className="bg-primary text-text py-2 px-4 rounded hover:bg-primary/80 transition"
      >
        Create Session
      </button>
    </form>
  );
}
