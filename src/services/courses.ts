import { createClient } from '@/lib/supabase/client';
import type {
  Course,
  Enrollment,
  EnrollmentStatus,
  CreateCourseInput,
  UpdateCourseInput,
  UpdateEnrollmentInput,
} from '@/types/database';

// 1. READ (Instructor): Fetch only courses owned by the authenticated instructor (draft + published)
export async function getInstructorCourses(
  instructorId: string
): Promise<Course[]> {
  if (!instructorId) {
    return [];
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .eq('created_by', instructorId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch instructor courses: ${error.message}`);
  }

  return (data as Course[]) ?? [];
}

// 2. READ (Student): Fetch all published courses available in the catalog
export async function getPublishedCourses(): Promise<Course[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch available courses: ${error.message}`);
  }

  return (data as Course[]) ?? [];
}

// 3. CREATE (Instructor): Persist a new course owned by the authenticated instructor
export async function createCourse(input: CreateCourseInput): Promise<Course> {
  const title = input.title.trim();
  const category = input.category.trim();

  if (!title || !category) {
    throw new Error('Course title and category are required.');
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Authentication required. Please log in to create a course.');
  }

  const { data, error } = await supabase
    .from('courses')
    .insert({
      title,
      description: input.description?.trim() || null,
      category,
      difficulty: input.difficulty,
      total_lessons: Math.max(1, Math.floor(input.total_lessons)),
      thumbnail_url: input.thumbnail_url?.trim() || null,
      status: input.status,
      created_by: user.id,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '42501') {
      throw new Error(
        'Permission denied: Only instructor accounts can create courses.'
      );
    }
    throw new Error(`Database error while creating course: ${error.message}`);
  }

  return data as Course;
}

// 4. UPDATE (Instructor): Modify an existing course owned by the authenticated instructor
export async function updateCourse(
  courseId: string,
  input: UpdateCourseInput
): Promise<Course> {
  if (!courseId) {
    throw new Error('Invalid course ID.');
  }

  const title = input.title.trim();
  const category = input.category.trim();

  if (!title || !category) {
    throw new Error('Course title and category are required.');
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Authentication required. Please log in to edit courses.');
  }

  const { data, error } = await supabase
    .from('courses')
    .update({
      title,
      description: input.description?.trim() || null,
      category,
      difficulty: input.difficulty,
      total_lessons: Math.max(1, Math.floor(input.total_lessons)),
      thumbnail_url: input.thumbnail_url?.trim() || null,
      status: input.status,
    })
    .eq('id', courseId)
    .eq('created_by', user.id)
    .select('*')
    .maybeSingle();

  if (error) {
    if (error.code === '42501') {
      throw new Error(
        'Permission denied: You do not have authorization to edit this course.'
      );
    }
    throw new Error(`Database error while updating course: ${error.message}`);
  }

  if (!data) {
    throw new Error(
      'Update blocked: Course not found or you do not own this course.'
    );
  }

  return data as Course;
}

// 5. DELETE (Instructor): Permanently remove an owned course after verifying DB deletion
export async function deleteCourse(
  courseId: string
): Promise<{ deletedId: string }> {
  if (!courseId) {
    throw new Error('Invalid course ID.');
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Authentication required. Please log in to delete courses.');
  }

  const { data, error } = await supabase
    .from('courses')
    .delete()
    .eq('id', courseId)
    .eq('created_by', user.id)
    .select('id');

  if (error) {
    if (error.code === '23503') {
      throw new Error(
        'Cannot delete this course because active student enrollments still reference it.'
      );
    }
    if (error.code === '42501') {
      throw new Error(
        'Permission denied: You do not have authorization to delete this course.'
      );
    }
    throw new Error(`Database error while deleting course: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error(
      'Deletion blocked: Course not found or you do not own this course.'
    );
  }

  return { deletedId: data[0].id as string };
}

// 6. READ (Student): Fetch enrolled courses for the logged-in student
export async function getUserEnrollments(): Promise<Enrollment[]> {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return [];
  }

  const { data, error } = await supabase
    .from('enrollments')
    .select('*, courses(*)')
    .eq('user_id', user.id)
    .order('enrolled_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch enrollments: ${error.message}`);
  }

  return (data as Enrollment[]) ?? [];
}

// 7. READ (Instructor Analytics): Fetch enrollments strictly for the instructor's owned courses
export async function getInstructorCourseEnrollments(
  courseIds: string[]
): Promise<Enrollment[]> {
  if (!courseIds.length) {
    return [];
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('enrollments')
    .select('*, courses(*)')
    .in('course_id', courseIds)
    .order('enrolled_at', { ascending: true });

  if (error) {
    throw new Error(
      `Failed to fetch course enrollment analytics: ${error.message}`
    );
  }

  return (data as Enrollment[]) ?? [];
}

// 8. CREATE (Student): Enroll the logged-in student in a published course
export async function enrollInCourse(courseId: string): Promise<Enrollment> {
  if (!courseId) {
    throw new Error('Invalid course selected for enrollment.');
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Authentication required. Please log in to enroll.');
  }

  const { data, error } = await supabase
    .from('enrollments')
    .insert({
      user_id: user.id,
      course_id: courseId,
      completed_lessons: 0,
      progress_percent: 0,
      status: 'in_progress',
    })
    .select('*, courses(*)')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('You are already enrolled in this course.');
    }
    if (error.code === '42501') {
      throw new Error(
        'Enrollment denied: You can only enroll in published courses.'
      );
    }
    throw new Error(`Failed to enroll in course: ${error.message}`);
  }

  return data as Enrollment;
}

// 9. UPDATE (Student): Update lesson completion progress on the student's own enrollment
export async function updateEnrollmentProgress(
  enrollmentId: string,
  input: UpdateEnrollmentInput
): Promise<Enrollment> {
  if (!enrollmentId) {
    throw new Error('Invalid enrollment ID.');
  }

  const totalLessons = Math.max(1, Math.floor(input.total_lessons));
  const completedLessons = Math.floor(input.completed_lessons);

  if (completedLessons < 0 || completedLessons > totalLessons) {
    throw new Error(
      `Completed lessons must be between 0 and ${totalLessons}.`
    );
  }

  const progressPercent = Math.min(
    100,
    Math.round((completedLessons / totalLessons) * 100)
  );
  const status: EnrollmentStatus =
    completedLessons >= totalLessons ? 'completed' : 'in_progress';

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Authentication required. Please log in to update progress.');
  }

  const { data, error } = await supabase
    .from('enrollments')
    .update({
      completed_lessons: completedLessons,
      progress_percent: progressPercent,
      status,
    })
    .eq('id', enrollmentId)
    .eq('user_id', user.id)
    .select('*, courses(*)')
    .maybeSingle();

  if (error) {
    if (error.code === '42501') {
      throw new Error(
        'Permission denied: You can only update your own enrollment.'
      );
    }
    throw new Error(`Database error while updating progress: ${error.message}`);
  }

  if (!data) {
    throw new Error(
      'Update blocked: Enrollment not found or you do not own this record.'
    );
  }

  return data as Enrollment;
}

// 10. DELETE (Student): Unenroll by deleting the student's own enrollment row
export async function deleteEnrollment(
  enrollmentId: string
): Promise<{ deletedId: string }> {
  if (!enrollmentId) {
    throw new Error('Invalid enrollment ID.');
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Authentication required. Please log in to unenroll.');
  }

  const { data, error } = await supabase
    .from('enrollments')
    .delete()
    .eq('id', enrollmentId)
    .eq('user_id', user.id)
    .select('id');

  if (error) {
    if (error.code === '42501') {
      throw new Error(
        'Permission denied: You can only remove your own enrollment.'
      );
    }
    throw new Error(`Database error while unenrolling: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error(
      'Deletion blocked: Enrollment not found or you do not own this record.'
    );
  }

  return { deletedId: data[0].id as string };
}