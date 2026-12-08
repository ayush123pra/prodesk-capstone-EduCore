export type CourseStatus = 'draft' | 'published';
export type CourseDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type EnrollmentStatus = 'in_progress' | 'completed';
export type UserRole = 'instructor' | 'student';

export interface Course {
  id: string;
  title: string;
  description: string | null;
  category: string;
  difficulty: CourseDifficulty | string;
  total_lessons: number;
  thumbnail_url: string | null;
  status: CourseStatus;
  created_by: string;
  created_at: string;
  updated_at?: string;
}

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  completed_lessons: number;
  progress_percent: number;
  status: EnrollmentStatus;
  enrolled_at: string;
  updated_at?: string;
  courses?: Course | null;
}

export interface CreateCourseInput {
  title: string;
  description?: string;
  category: string;
  difficulty: CourseDifficulty;
  total_lessons: number;
  thumbnail_url?: string;
  status: CourseStatus;
}

export interface UpdateCourseInput {
  title: string;
  description?: string;
  category: string;
  difficulty: CourseDifficulty;
  total_lessons: number;
  thumbnail_url?: string;
  status: CourseStatus;
}

export interface UpdateEnrollmentInput {
  completed_lessons: number;
  total_lessons: number;
}