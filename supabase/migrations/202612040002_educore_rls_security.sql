-- ============================================================================
-- Migration 0002: EduCore Row Level Security (RLS) & Role Grants
-- Enforces strict auth.uid() ownership isolation at the PostgreSQL layer
-- ============================================================================

-- 1. Schema & Table Privileges (Least-Privilege for anon and authenticated)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON TABLE public.courses FROM anon, authenticated;
GRANT SELECT ON TABLE public.courses TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.courses TO authenticated;

REVOKE ALL ON TABLE public.enrollments FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.enrollments TO authenticated;

-- 2. Enable & Force Row Level Security on Every Exposed Table
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

-- 3. Drop Any Legacy or Overly Permissive Policies on public.courses
DROP POLICY IF EXISTS "Anyone can view courses" ON public.courses;
DROP POLICY IF EXISTS "Authenticated users can view catalog courses" ON public.courses;
DROP POLICY IF EXISTS "Authenticated users can create courses" ON public.courses;
DROP POLICY IF EXISTS "Instructors can create own courses" ON public.courses;
DROP POLICY IF EXISTS "Users can update their own courses" ON public.courses;
DROP POLICY IF EXISTS "Instructors can update own courses" ON public.courses;
DROP POLICY IF EXISTS "Users can delete their own courses" ON public.courses;
DROP POLICY IF EXISTS "Instructors can delete own courses" ON public.courses;

-- 4. Create Strict Policies for public.courses
-- SELECT: Any authenticated user can browse the course catalog
CREATE POLICY "Authenticated users can view catalog courses"
  ON public.courses
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- INSERT: Creators/instructors can only insert courses stamped with their own auth.uid()
CREATE POLICY "Instructors can create own courses"
  ON public.courses
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- UPDATE: Only the course owner (created_by = auth.uid()) can edit course details
CREATE POLICY "Instructors can update own courses"
  ON public.courses
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

-- DELETE: Only the course owner (created_by = auth.uid()) can delete their course
CREATE POLICY "Instructors can delete own courses"
  ON public.courses
  FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- 5. Drop Any Legacy or Overly Permissive Policies on public.enrollments
DROP POLICY IF EXISTS "Users can view own enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Students can view own enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Users can enroll themselves" ON public.enrollments;
DROP POLICY IF EXISTS "Students can create own enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Users can update own enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Students can update own progress" ON public.enrollments;
DROP POLICY IF EXISTS "Students can delete own enrollments" ON public.enrollments;

-- 6. Create Strict Policies for public.enrollments
-- SELECT: Students can only read their own enrollments and progress
CREATE POLICY "Students can view own enrollments"
  ON public.enrollments
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- INSERT: Students can only enroll themselves (user_id must equal auth.uid())
CREATE POLICY "Students can create own enrollments"
  ON public.enrollments
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: Students can only update lesson progress on their own enrollments
CREATE POLICY "Students can update own progress"
  ON public.enrollments
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE: Students can only unenroll/delete their own enrollment records
CREATE POLICY "Students can delete own enrollments"
  ON public.enrollments
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);