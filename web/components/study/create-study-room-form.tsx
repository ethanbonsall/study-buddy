import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

interface CreateStudyRoomFormProps {
  onSuccess?: () => void;
  courses: { id: string; major: string; section: string }[];
}

export function CreateStudyRoomForm({
  onSuccess,
  courses,
}: CreateStudyRoomFormProps) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [courseId, setCourseId] = useState("");
  const supabase = createSupabaseComponentClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !description || !courseId) return;

    setLoading(true);
    try {
      const { error } = await supabase.from("study_rooms").insert({
        name,
        description,
        course_id: courseId,
      });

      if (error) throw error;
      setName("");
      setDescription("");
      setCourseId("");
      onSuccess?.();
    } catch (error) {
      console.error("Failed to create study room:", error);
      alert("Failed to create study room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Room Name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>

      <div>
        <Label htmlFor="course">Course</Label>
        <Select value={courseId} onValueChange={setCourseId}>
          <SelectTrigger>
            <SelectValue placeholder="Select a course" />
          </SelectTrigger>
          <SelectContent>
            {courses.map((course) => (
              <SelectItem key={course.id} value={course.id}>
                {course.major} {course.section}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Creating..." : "Create Study Room"}
      </Button>
    </form>
  );
}
