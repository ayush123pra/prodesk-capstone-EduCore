-- ============================================================================
-- Migration 0003: Course Status, Thumbnail URL, Indexes & Role-Scoped RLS (P0)
-- ============================================================================

-- 1. Add thumbnail_url and status columns to public.courses
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS thumbnail_url text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'published';

-- 2. Enforce valid status values ('draft' or 'published') scoped to public.courses
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'courses_status_check'
      AND conrelid = 'public.courses'::regclass
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_status_check
      CHECK (status IN ('draft', 'published'));
  END IF;
END $$;

-- 3. Composite indexes for fast Student catalog and Instructor dashboard reads
CREATE INDEX IF NOT EXISTS idx_courses_status
  ON public.courses(status);

CREATE INDEX IF NOT EXISTS idx_courses_status_created_at
  ON public.courses(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_courses_created_by_created_at
  ON public.courses(created_by, created_at DESC);

-- 4. Ensure Row Level Security is enabled on both P0 tables
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

-- 5. Role-scoped SELECT policy on public.courses:
--    - Instructors can read all courses they own ('draft' and 'published')
--    - Students (any authenticated user) can only read 'published' courses
DROP POLICY IF EXISTS "Authenticated users can view catalog courses" ON public.courses;

CREATE POLICY "Authenticated users can view catalog courses"
  ON public.courses
  FOR SELECT
  TO authenticated
  USING (
    status = 'published'
    OR auth.uid() = created_by
  );

-- 6. Role-scoped INSERT guardrail on public.courses:
--    - Blocks 'student' accounts from inserting courses at the database level
--    - Allows 'instructor' accounts (and legacy accounts with unset role metadata)
DROP POLICY IF EXISTS "Only instructors can insert courses" ON public.courses;

CREATE POLICY "Only instructors can insert courses"
  ON public.courses
  AS RESTRICTIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'instructor') = 'instructor'
  );

-- 7. Enrollment INSERT guardrail on public.enrollments:
--    - Prevents students from enrolling in unpublished ('draft') courses
DROP POLICY IF EXISTS "Students can only enroll in published courses" ON public.enrollments;

CREATE POLICY "Students can only enroll in published courses"
  ON public.enrollments
  AS RESTRICTIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.courses c
      WHERE c.id = course_id
        AND c.status = 'published'
    )
  );