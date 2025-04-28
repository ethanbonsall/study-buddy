import Link from "next/link";
import { useRouter } from "next/router";
import { Clock, Brain, Star, Users } from "lucide-react";

export function StudyHeader() {
  const router = useRouter();
  const currentPath = router.pathname;

  const navItems = [
    { href: "/sessions", label: "Study Sessions", icon: Clock },
    { href: "/study", label: "Pomodoro Timer", icon: Brain },
    { href: "/rating", label: "Rate My Professor", icon: Star },
    { href: "/study-rooms", label: "Study Rooms", icon: Users },
  ];

  return (
    <header className="border-b bg-background">
      <div className="container mx-auto px-4 h-14 flex items-center justify-between">
        <nav className="flex items-center space-x-6">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center space-x-2 text-sm font-medium transition-colors hover:text-primary
                ${currentPath === href ? "text-primary" : "text-muted-foreground"}`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}