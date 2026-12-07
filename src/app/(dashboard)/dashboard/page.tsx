'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import CreateCourseForm from '@/components/dashboard/CreateCourseForm';
import EditCourseModal from '@/components/dashboard/EditCourseModal';
import EditEnrollmentModal from '@/components/dashboard/EditEnrollmentModal';
import DeleteConfirmModal from '@/components/dashboard/DeleteConfirmModal';
import CourseCharts from '@/components/dashboard/CourseCharts';
import { buildDashboardAnalytics } from '@/lib/analytics';
import {
  getInstructorCourses,
  getInstructorCourseEnrollments,
  getPublishedCourses,
  getUserEnrollments,
  enrollInCourse,
  deleteCourse,
  deleteEnrollment,
} from '@/services/courses';
import type { Course, Enrollment, UserRole } from '@/types/database';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Layers,
  Loader2,
  AlertCircle,
  Plus,
  X,
  UserCheck,
  RefreshCw,
  Pencil,
  Trash2,
  Users,
  Activity,
} from 'lucide-react';

type DeleteTarget =
  | { type: 'course'; record: Course }
  | { type: 'enrollment'; record: Enrollment }
  | null;

export default function DashboardPage() {
  const router = useRouter();
  const user = useUserStore((state) => state.user);

  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(true);
  const [failedThumbnails, setFailedThumbnails] = useState<
    Record<string, boolean>
  >({});

  // Phase 2 (P1) Modal State
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editingEnrollment, setEditingEnrollment] = useState<Enrollment | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Derive role from Supabase user_metadata (defaults to 'instructor' if unset)
  const role: UserRole =
    user?.user_metadata?.role === 'student' ? 'student' : 'instructor';

  const fetchRecords = useCallback(async () => {
    if (!user) return null;

    if (role === 'instructor') {
      const ownedCourses = await getInstructorCourses(user.id);
      const courseIds = ownedCourses.map((course) => course.id);
      const ownedEnrollments = await getInstructorCourseEnrollments(courseIds);
      return { courses: ownedCourses, enrollments: ownedEnrollments };
    }

    const [availableCourses, studentEnrollments] = await Promise.all([
      getPublishedCourses(),
      getUserEnrollments(),
    ]);
    return { courses: availableCourses, enrollments: studentEnrollments };
  }, [user, role]);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;

    try {
      setLoadingData(true);
      setError(null);
      const result = await fetchRecords();
      if (result) {
        setCourses(result.courses);
        setEnrollments(result.enrollments);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load records from Supabase.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [user, fetchRecords]);

  useEffect(() => {
    if (!user) return;
    let isCancelled = false;

    fetchRecords()
      .then((result) => {
        if (!isCancelled && result) {
          setCourses(result.courses);
          setEnrollments(result.enrollments);
          setError(null);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load records from Supabase.'
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoadingData(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [user, fetchRecords]);

  // Phase 3 (P2): Recompute KPI cards & Recharts datasets automatically whenever data changes
  const analytics = useMemo(
    () => buildDashboardAnalytics(courses, enrollments, role),
    [courses, enrollments, role]
  );

  // Prevent hydration mismatch before Zustand auth state initializes
  if (!user) return null;

  const fullName = user.user_metadata?.full_name || 'User';
  const enrolledCourseIds = new Set(enrollments.map((item) => item.course_id));
  const { summary } = analytics;

  // CREATE sync (Instructor Course)
  const handleCourseCreated = (newCourse: Course) => {
    setCourses((prev) => [
      newCourse,
      ...prev.filter((existing) => existing.id !== newCourse.id),
    ]);
    setError(null);
    setActionSuccess(`Course "${newCourse.title}" created successfully.`);
    router.refresh();
  };

  // UPDATE sync (Instructor Course)
  const handleCourseUpdated = (updatedCourse: Course) => {
    setCourses((prev) =>
      prev.map((item) => (item.id === updatedCourse.id ? updatedCourse : item))
    );
    setFailedThumbnails((prev) => {
      if (!prev[updatedCourse.id]) return prev;
      const next = { ...prev };
      delete next[updatedCourse.id];
      return next;
    });
    setError(null);
    setActionSuccess(
      `Course "${updatedCourse.title}" updated in Supabase (${updatedCourse.status}).`
    );
    router.refresh();
  };

  // UPDATE sync (Student Enrollment Progress)
  const handleEnrollmentUpdated = (updatedEnrollment: Enrollment) => {
    setEnrollments((prev) =>
      prev.map((item) =>
        item.id === updatedEnrollment.id ? updatedEnrollment : item
      )
    );
    setError(null);
    setActionSuccess(
      `Progress updated to ${updatedEnrollment.progress_percent}% for "${
        updatedEnrollment.courses?.title ?? 'course'
      }".`
    );
    router.refresh();
  };

  // CREATE sync (Student Enrollment)
  const handleEnroll = async (course: Course) => {
    try {
      setEnrollingId(course.id);
      setError(null);
      setActionSuccess(null);

      const newEnrollment = await enrollInCourse(course.id);
      setEnrollments((prev) => [
        newEnrollment,
        ...prev.filter((existing) => existing.id !== newEnrollment.id),
      ]);
      setActionSuccess(`Successfully enrolled in "${course.title}".`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to enroll in course.'
      );
    } finally {
      setEnrollingId(null);
    }
  };

  // DELETE handler (executes real Supabase DELETE and updates state ONLY after DB confirmation)
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      setDeleteError(null);
      setError(null);
      setActionSuccess(null);

      if (deleteTarget.type === 'course') {
        const { deletedId } = await deleteCourse(deleteTarget.record.id);
        setCourses((prev) => prev.filter((item) => item.id !== deletedId));
        setEnrollments((prev) =>
          prev.filter((item) => item.course_id !== deletedId)
        );
        setActionSuccess(
          `Course "${deleteTarget.record.title}" permanently deleted from Supabase.`
        );
      } else {
        const { deletedId } = await deleteEnrollment(deleteTarget.record.id);
        setEnrollments((prev) => prev.filter((item) => item.id !== deletedId));
        setActionSuccess(
          `Unenrolled from "${
            deleteTarget.record.courses?.title ?? 'course'
          }" successfully.`
        );
      }

      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete record.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const openDeleteCourseModal = (course: Course) => {
    setDeleteError(null);
    setDeleteTarget({ type: 'course', record: course });
  };

  const openDeleteEnrollmentModal = (enrollment: Enrollment) => {
    setDeleteError(null);
    setDeleteTarget({ type: 'enrollment', record: enrollment });
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setDeleteError(null);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header with User Info, Role Badge & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Welcome back, {fullName}!
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-0.5 text-xs font-semibold capitalize text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <UserCheck className="h-3.5 w-3.5" />
              {role}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
            <span>{user.email}</span>
            <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600"></span>
            <span className="font-mono text-xs">UID: {user.id}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>

          {role === 'instructor' && (
            <button
              type="button"
              onClick={() => setShowForm((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              {showForm ? (
                <X className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {showForm ? 'Close Form' : 'New Course'}
            </button>
          )}
        </div>
      </div>

      {/* Live Aggregated KPI Stats Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {role === 'instructor' ? (
          <>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <BookOpen className="h-6 w-6 text-blue-500" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.totalCourses}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Total Courses ({summary.draftCourses} Draft)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.publishedCourses}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Published Courses
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <Users className="h-6 w-6 text-indigo-500" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.uniqueEnrolledStudents}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Enrolled Students ({summary.totalEnrollments} Total)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <Activity className="h-6 w-6 text-purple-500" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.averageProgress}%
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Avg Learning Progress
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <BookOpen className="h-6 w-6 text-blue-500" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.totalCourses}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Available Courses
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <GraduationCap className="h-6 w-6 text-emerald-500" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.totalEnrollments}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Enrolled ({summary.ongoingCount} Ongoing)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <CheckCircle2 className="h-6 w-6 text-purple-500" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.completedCount}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Completed Courses
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <Activity className="h-6 w-6 text-amber-500" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.averageProgress}%
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Avg Learning Progress
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadDashboardData}
            className="shrink-0 rounded-md border border-red-300 px-2.5 py-1 text-xs font-medium hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/50"
          >
            Retry
          </button>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Phase 3 (P2): Dynamic Recharts Analytics Section */}
      <CourseCharts
        role={role}
        analytics={analytics}
        loading={loadingData}
        error={error}
        onRetry={loadDashboardData}
      />

      {/* Instructor Create Course Form */}
      {role === 'instructor' && showForm && (
        <CreateCourseForm onCourseCreated={handleCourseCreated} />
      )}

      {/* Student Enrolled Courses (with Update Progress & Unenroll/Delete) */}
      {role === 'student' && enrollments.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            My Enrolled Courses ({enrollments.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {enrollments.map((enrollment) => (
              <div
                key={enrollment.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {enrollment.courses?.title ?? 'Enrolled Course'}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {enrollment.courses?.category ?? 'Course'} •{' '}
                      {enrollment.completed_lessons} /{' '}
                      {enrollment.courses?.total_lessons ?? 0} lessons completed
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      enrollment.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}
                  >
                    {enrollment.progress_percent}%
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setEditingEnrollment(enrollment)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => openDeleteEnrollmentModal(enrollment)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Unenroll
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Role-Based Courses Grid */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {role === 'instructor'
              ? `My Created Courses (${courses.length})`
              : `Available Courses (${courses.length})`}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {role === 'instructor'
              ? 'Manage courses owned by your instructor account (Create, Edit, Delete)'
              : `Displaying published courses available for enrollment (${enrollments.length} enrolled)`}
          </p>
        </div>

        {loadingData ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-12 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            <span>Loading records from Supabase...</span>
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-950">
            <BookOpen className="mx-auto h-10 w-10 text-gray-400" />
            <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">
              {role === 'instructor'
                ? 'No courses created yet'
                : 'No published courses available'}
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {role === 'instructor'
                ? 'Use the Create New Course form above to publish or draft your first course.'
                : 'Check back once an instructor publishes courses to the catalog.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => {
              const isEnrolled = enrolledCourseIds.has(course.id);
              const isOwner =
                role === 'instructor' && course.created_by === user.id;
              const showThumbnail =
                Boolean(course.thumbnail_url) && !failedThumbnails[course.id];

              return (
                <article
                  key={course.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:border-blue-500/40 dark:border-gray-800 dark:bg-gray-950"
                >
                  <div>
                    {showThumbnail ? (
                      <img
                        src={course.thumbnail_url!}
                        alt={course.title}
                        onError={() =>
                          setFailedThumbnails((prev) => ({
                            ...prev,
                            [course.id]: true,
                          }))
                        }
                        className="h-40 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-32 w-full items-center justify-center bg-gradient-to-br from-blue-600/15 to-indigo-600/15">
                        <Layers className="h-9 w-9 text-blue-500" />
                      </div>
                    )}

                    <div className="p-5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                          {course.category}
                        </span>

                        {role === 'instructor' ? (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                              course.status === 'published'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {course.status}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {course.difficulty}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                        {course.title}
                      </h3>

                      <p className="mt-1.5 line-clamp-2 text-xs text-gray-600 dark:text-gray-400">
                        {course.description || 'No description provided.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-gray-100 px-5 py-3.5 dark:border-gray-800">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {course.total_lessons} Lessons • {course.difficulty}
                    </span>

                    {isOwner && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingCourse(course)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteCourseModal(course)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    )}

                    {role === 'student' &&
                      (isEnrolled ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Enrolled
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEnroll(course)}
                          disabled={enrollingId === course.id}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                        >
                          {enrollingId === course.id
                            ? 'Enrolling...'
                            : 'Enroll Now'}
                        </button>
                      ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Course Modal (Instructor) */}
      <EditCourseModal
        key={editingCourse?.id ?? 'edit-course-closed'}
        course={editingCourse}
        onClose={() => setEditingCourse(null)}
        onCourseUpdated={handleCourseUpdated}
      />

      {/* Edit Progress Modal (Student) */}
      <EditEnrollmentModal
        key={editingEnrollment?.id ?? 'edit-enrollment-closed'}
        enrollment={editingEnrollment}
        onClose={() => setEditingEnrollment(null)}
        onEnrollmentUpdated={handleEnrollmentUpdated}
      />

      {/* Delete Confirmation Dialog (Course or Enrollment) */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'course'
            ? 'Delete Course'
            : 'Unenroll from Course'
        }
        recordName={
          deleteTarget?.type === 'course'
            ? deleteTarget.record.title
            : deleteTarget?.record.courses?.title ?? 'Enrolled Course'
        }
        description={
          deleteTarget?.type === 'course'
            ? 'This will permanently delete the course record from Supabase PostgreSQL. This action cannot be undone.'
            : 'This will remove your enrollment and saved lesson progress for this course from Supabase PostgreSQL.'
        }
        confirmLabel={
          deleteTarget?.type === 'course' ? 'Delete Course' : 'Unenroll'
        }
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={closeDeleteModal}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}