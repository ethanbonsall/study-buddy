export interface StudySession {
  id: string;
  title: string;
  time: string | Date;
  course_id: string;
  owner: string;
  course?: {
    major: string;
    section: string;
  };
}
