import { useState } from "react";
import { createSchool } from "@/utils/supabase/queries/school";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ManageAcademicsPage() {
  const [schoolName, setSchoolName] = useState("");

  const handleCreateAll = async () => {
    try {
      await createSchool({ name: schoolName });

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
      <h1 className="text-2xl font-bold">Create School</h1>

      <input
        className="p-2 border rounded w-full"
        placeholder="School Name"
        value={schoolName}
        onChange={(e) => setSchoolName(e.target.value)}
      />

      <button
        onClick={handleCreateAll}
        className="bg-gray-600 text-white px-4 py-2 rounded"
      >
        Create School
      </button>
    </div>
  );
}
