import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { BotMessageSquare } from "lucide-react";
import { z } from "zod";
import { Profile } from "@/utils/supabase/models/profile";

type ProfileAvatarProps = {
  profile?: z.infer<typeof Profile>;
} & React.ComponentProps<typeof Avatar>;
export default function ProfileAvatar({
  profile,
  ...props
}: ProfileAvatarProps) {
  return (
    <Avatar {...props}>
      <AvatarImage src={profile?.avatar_url ?? ""} alt={profile?.username} />
      <AvatarFallback>
        <BotMessageSquare className="size-4" />
      </AvatarFallback>
    </Avatar>
  );
}
