-- ============================================================================
-- Migration 0005: Phase 3 (P2) — Instructor Read-Only Analytics RLS & Indexes
-- ============================================================================

-- 1. Indexes for fast enrollment aggregation and time-series trend queries
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id
  ON public.enrollments(course_id);

CREATE INDEX IF NOT EXISTS idx_enrollments_enrolled_at
  ON public.enrollments(enrolled_at);

-- 2. Allow instructors to SELECT enrollments ONLY for courses they own
--    (Students continue to see only their own enrollments via existing user_id policy)
DROP POLICY IF EXISTS "Instructors can view enrollments for own courses" ON public.enrollments;

CREATE POLICY "Instructors can view enrollments for own courses"
  ON public.enrollments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.courses c
      WHERE c.id = enrollments.course_id
        AND c.created_by = auth.uid()
    )
  );