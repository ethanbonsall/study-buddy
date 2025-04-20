import { cn } from "@/lib/utils";
import { useRouter } from "next/router";
import { useState } from "react";
import { Clock } from "lucide-react";

type ServerPomodoroSidebarItemProps = {
  selected?: boolean;
};

export default function ServerPomodoroSidebarItem({ 
  selected 
}: ServerPomodoroSidebarItemProps) {
  const router = useRouter();
  const [isHovering, setIsHovering] = useState<boolean>(false);

  return (
    <div
      className={cn(
        "flex flex-row items-center hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:rounded-lg gap-2 px-2 text-base leading-tight whitespace-nowrap text-muted-foreground",
        selected || isHovering
          ? "bg-sidebar-accent text-sidebar-accent-foreground rounded-lg"
          : ""
      )}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onClick={() => router.push("/study")}
    >
      <Clock className="size-6 my-2" /> Pomodoro Timer
    </div>
  );
}