-- ============================================================================
-- Migration 0004: Phase 2 (P1) — Strict UPDATE/DELETE RLS, Ownership & Triggers
-- ============================================================================

-- 1. Ensure updated_at columns exist on both tables
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 2. Reusable trigger function to stamp updated_at on every real UPDATE
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_courses_set_updated_at ON public.courses;
CREATE TRIGGER trg_courses_set_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_enrollments_set_updated_at ON public.enrollments;
CREATE TRIGGER trg_enrollments_set_updated_at
  BEFORE UPDATE ON public.enrollments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Ensure Row Level Security is enabled
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

-- 4. COURSES: Owner + Instructor-only UPDATE policy
--    Prevents students and non-owner instructors from updating or reassigning created_by
DROP POLICY IF EXISTS "Instructors can update own courses" ON public.courses;
DROP POLICY IF EXISTS "Only instructors can update own courses" ON public.courses;

CREATE POLICY "Only instructors can update own courses"
  ON public.courses
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = created_by
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'instructor') = 'instructor'
  )
  WITH CHECK (
    auth.uid() = created_by
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'instructor') = 'instructor'
  );

-- 5. COURSES: Owner + Instructor-only DELETE policy
DROP POLICY IF EXISTS "Instructors can delete own courses" ON public.courses;
DROP POLICY IF EXISTS "Only instructors can delete own courses" ON public.courses;

CREATE POLICY "Only instructors can delete own courses"
  ON public.courses
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = created_by
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'instructor') = 'instructor'
  );

-- 6. ENROLLMENTS: Owner-only UPDATE policy (students can only edit their own progress)
DROP POLICY IF EXISTS "Users can update own enrollments" ON public.enrollments;

CREATE POLICY "Users can update own enrollments"
  ON public.enrollments
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 7. ENROLLMENTS: Owner-only DELETE policy (students can unenroll only themselves)
DROP POLICY IF EXISTS "Users can delete own enrollments" ON public.enrollments;

CREATE POLICY "Users can delete own enrollments"
  ON public.enrollments
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);