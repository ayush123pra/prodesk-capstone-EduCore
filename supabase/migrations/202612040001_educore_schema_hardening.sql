-- ============================================================================
-- Migration 0001: EduCore Core Schema, Constraints, Triggers & Indexes
-- Preserves existing public.courses and public.enrollments tables/data
-- ============================================================================

-- 1. Shared trigger function to automatically maintain updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Courses Table (Instructor/Creator-Owned Catalog Entities)
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text NOT NULL,
  difficulty text NOT NULL DEFAULT 'Beginner',
  total_lessons integer NOT NULL DEFAULT 1,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Safely add updated_at if upgrading an existing courses table
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Enforce foreign key and domain constraints on public.courses
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'courses_created_by_fkey'
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_created_by_fkey
      FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'courses_title_not_empty'
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_title_not_empty
      CHECK (char_length(trim(title)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'courses_difficulty_check'
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_difficulty_check
      CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'courses_total_lessons_positive'
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_total_lessons_positive
      CHECK (total_lessons > 0);
  END IF;
END $$;

DROP TRIGGER IF EXISTS set_courses_updated_at ON public.courses;
CREATE TRIGGER set_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3. Enrollments & Learning Progress Table (Student-Owned Records)
CREATE TABLE IF NOT EXISTS public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  completed_lessons integer NOT NULL DEFAULT 0,
  progress_percent integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'in_progress',
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Safely add updated_at if upgrading an existing enrollments table
ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Enforce foreign keys, uniqueness, and progress bounds on public.enrollments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enrollments_user_id_fkey'
  ) THEN
    ALTER TABLE public.enrollments
      ADD CONSTRAINT enrollments_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enrollments_course_id_fkey'
  ) THEN
    ALTER TABLE public.enrollments
      ADD CONSTRAINT enrollments_course_id_fkey
      FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enrollments_user_course_unique'
  ) THEN
    ALTER TABLE public.enrollments
      ADD CONSTRAINT enrollments_user_course_unique
      UNIQUE (user_id, course_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enrollments_completed_lessons_non_negative'
  ) THEN
    ALTER TABLE public.enrollments
      ADD CONSTRAINT enrollments_completed_lessons_non_negative
      CHECK (completed_lessons >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enrollments_progress_percent_range'
  ) THEN
    ALTER TABLE public.enrollments
      ADD CONSTRAINT enrollments_progress_percent_range
      CHECK (progress_percent >= 0 AND progress_percent <= 100);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enrollments_status_check'
  ) THEN
    ALTER TABLE public.enrollments
      ADD CONSTRAINT enrollments_status_check
      CHECK (status IN ('in_progress', 'completed'));
  END IF;
END $$;

DROP TRIGGER IF EXISTS set_enrollments_updated_at ON public.enrollments;
CREATE TRIGGER set_enrollments_updated_at
  BEFORE UPDATE ON public.enrollments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Performance Indexes for Ownership Lookups, Joins & Analytics
CREATE INDEX IF NOT EXISTS idx_courses_created_by ON public.courses(created_by);
CREATE INDEX IF NOT EXISTS idx_courses_category ON public.courses(category);
CREATE INDEX IF NOT EXISTS idx_courses_created_at ON public.courses(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON public.enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON public.enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON public.enrollments(status);