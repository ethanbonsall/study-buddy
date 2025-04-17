"use client";

import { useRouter } from "next/router";
import { Calendar } from "lucide-react";

type Props = {
  selected?: boolean;
};

export default function ServerSessionsSidebarItem({ selected }: Props) {
  const router = useRouter();

  return (
    <div
      className={`flex flex-row items-center gap-2 px-2 text-base leading-tight whitespace-nowrap text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:rounded-lg cursor-pointer ${
        selected ? "bg-sidebar-accent text-sidebar-accent-foreground rounded-lg" : ""
      }`}
      onClick={() => router.push(`/sessions`)}
    >
      <Calendar className="size-6 my-2" /> Sessions
    </div>
  );
}
