import { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/router";
import { 
    Users, 
    MessageSquare, 
    StickyNote, 
    BookOpen, 
    Star, 
    ChevronDown 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface MainHeaderProps {
    user: User;
}

export function MainHeader({ user }: MainHeaderProps) {
    const router = useRouter();

    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-14 items-center">
                {/* Logo/Brand */}
                <Link href="/" className="mr-6 flex items-center space-x-2">
                    <BookOpen className="h-6 w-6" />
                    <span className="font-bold">StudyHub</span>
                </Link>

                {/* Main Navigation */}
                <nav className="flex flex-1 items-center space-x-6 text-sm font-medium">
                    {/* Study Groups Dropdown */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                Study Groups
                                <ChevronDown className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-48">
                            <DropdownMenuItem>
                                <Link href="/groups/create">Create Group</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                                <Link href="/groups">Browse Groups</Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    {/* Main Nav Items */}
                    <Link href="/channels" className={cn(
                        "flex items-center gap-2 hover:text-primary transition-colors",
                        router.pathname.includes("/channels") && "text-primary"
                    )}>
                        <MessageSquare className="h-4 w-4" />
                        Channels
                    </Link>

                    <Link href="/notes" className={cn(
                        "flex items-center gap-2 hover:text-primary transition-colors",
                        router.pathname.includes("/notes") && "text-primary"
                    )}>
                        <StickyNote className="h-4 w-4" />
                        Notes
                    </Link>

                    <Link href="/study-rooms" className={cn(
                        "flex items-center gap-2 hover:text-primary transition-colors",
                        router.pathname.includes("/study-rooms") && "text-primary"
                    )}>
                        <Users className="h-4 w-4" />
                        Study Rooms
                    </Link>

                    <Link href="/ratings" className={cn(
                        "flex items-center gap-2 hover:text-primary transition-colors",
                        router.pathname.includes("/ratings") && "text-primary"
                    )}>
                        <Star className="h-4 w-4" />
                        Rate
                    </Link>
                </nav>

                {/* User Menu */}
                <div className="ml-auto flex items-center space-x-4">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={user.user_metadata.avatar_url} alt={user.email || ''} />
                                    <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
                                </Avatar>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuItem>Profile</DropdownMenuItem>
                            <DropdownMenuItem>Settings</DropdownMenuItem>
                            <DropdownMenuItem className="text-red-500">Sign Out</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    );
}