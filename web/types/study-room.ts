export interface StudyRoom {
  id: string;
  name: string;
  description: string;
  course_id?: string;
  created_at: string;
  updated_at: string;
  course?: {
    major: string;
    section: string;
    id: string;
  };
  participant_count?: number;
}

export interface StudyRoomParticipant {
  room_id: string;
  user_id: string;
  joined_at: string;
  profile: {
    avatar_url: string | null;
    full_name: string;
  };
}

export interface StudyRoomMessage {
  id: string;
  room_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile: {
    avatar_url: string | null;
    full_name: string;
  };
}
