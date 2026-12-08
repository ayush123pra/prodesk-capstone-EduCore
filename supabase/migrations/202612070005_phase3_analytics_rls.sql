-- Allow instructors to read enrollment records ONLY for courses they own
CREATE POLICY "Instructors can view enrollments for own courses"
  ON public.enrollments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.courses
      WHERE public.courses.id = public.enrollments.course_id
        AND public.courses.created_by = auth.uid()
    )
  );