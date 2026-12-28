'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useUserStore } from '@/store/userStore';
import dynamic from 'next/dynamic';

const CourseCharts = dynamic(
  () => import('@/components/dashboard/CourseCharts'),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950" />
        <div className="h-72 animate-pulse rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950" />
      </div>
    ),
  }
);

const CreateCourseForm = dynamic(
  () => import('@/components/dashboard/CreateCourseForm'),
  {
    loading: () => (
      <div className="h-64 animate-pulse rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950" />
    ),
  }
);

const EditCourseModal = dynamic(
  () => import('@/components/dashboard/EditCourseModal'),
  { ssr: false }
);

const EditEnrollmentModal = dynamic(
  () => import('@/components/dashboard/EditEnrollmentModal'),
  { ssr: false }
);

const DeleteConfirmModal = dynamic(
  () => import('@/components/dashboard/DeleteConfirmModal'),
  { ssr: false }
);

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
  Compass,
} from 'lucide-react';

type DeleteTarget =
  | { type: 'course'; record: Course }
  | { type: 'enrollment'; record: Enrollment }
  | null;

function DashboardInitSkeleton() {
  return (
    <div className="min-w-0 animate-pulse space-y-6" aria-busy="true">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-gray-200 dark:bg-gray-800" />
          <div className="h-4 w-72 max-w-full rounded bg-gray-200 dark:bg-gray-800" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 rounded-lg bg-gray-200 dark:bg-gray-800" />
          <div className="h-9 w-32 rounded-lg bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((card) => (
          <div
            key={card}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950 sm:p-5"
          >
            <div className="h-8 w-8 rounded-lg bg-gray-200 dark:bg-gray-800" />
            <div className="flex-1 space-y-2">
              <div className="h-6 w-14 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-72 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950" />
        <div className="h-72 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950" />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="h-32 w-full bg-gray-200 dark:bg-gray-800" />
            <div className="space-y-3 p-5">
              <div className="h-4 w-24 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-5 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-3 w-full rounded bg-gray-200 dark:bg-gray-800" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const user = useUserStore((state) => state.user);

  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [failedThumbnails, setFailedThumbnails] = useState<
    Record<string, boolean>
  >({});

  // Modal State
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
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to load records from Supabase.';
      setError(message);
      toast.error(message);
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
          const message =
            err instanceof Error
              ? err.message
              : 'Failed to load records from Supabase.';
          setError(message);
          toast.error(message);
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

  const analytics = useMemo(
    () => buildDashboardAnalytics(courses, enrollments, role),
    [courses, enrollments, role]
  );

  // Show skeleton instead of blank screen while Zustand auth state initializes
  if (!user) {
    return <DashboardInitSkeleton />;
  }

  const fullName = user.user_metadata?.full_name || 'User';
  const enrolledCourseIds = new Set(enrollments.map((item) => item.course_id));
  const { summary } = analytics;

  const scrollToElement = (elementId: string) => {
    requestAnimationFrame(() => {
      document
        .getElementById(elementId)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleStartCreateCourse = () => {
    setShowForm(true);
    scrollToElement('create-course-form');
  };

  const handleBrowseCourses = () => {
    scrollToElement('courses');
  };

  // CREATE sync (Instructor Course)
  const handleCourseCreated = (newCourse: Course) => {
    setCourses((prev) => [
      newCourse,
      ...prev.filter((existing) => existing.id !== newCourse.id),
    ]);
    setError(null);
    toast.success(`Course "${newCourse.title}" saved (${newCourse.status}).`);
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
    toast.success(
      `Course "${updatedCourse.title}" updated (${updatedCourse.status}).`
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
    toast.success(
      `Progress updated to ${updatedEnrollment.progress_percent}% for "${
        updatedEnrollment.courses?.title ?? 'course'
      }".`
    );
    router.refresh();
  };

  // CREATE sync (Student Enrollment)
  const handleEnroll = async (course: Course) => {
    if (enrollingId !== null) return;

    try {
      setEnrollingId(course.id);
      setError(null);

      const newEnrollment = await enrollInCourse(course.id);
      setEnrollments((prev) => [
        newEnrollment,
        ...prev.filter((existing) => existing.id !== newEnrollment.id),
      ]);
      toast.success(`Successfully enrolled in "${course.title}".`);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to enroll in course.';
      setError(message);
      toast.error(message);
    } finally {
      setEnrollingId(null);
    }
  };

  // DELETE handler (executes real Supabase DELETE and updates state ONLY after DB confirmation)
  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;

    try {
      setIsDeleting(true);
      setDeleteError(null);
      setError(null);

      if (deleteTarget.type === 'course') {
        const { deletedId } = await deleteCourse(deleteTarget.record.id);
        setCourses((prev) => prev.filter((item) => item.id !== deletedId));
        setEnrollments((prev) =>
          prev.filter((item) => item.course_id !== deletedId)
        );
        toast.success(`Course "${deleteTarget.record.title}" deleted.`);
      } else {
        const { deletedId } = await deleteEnrollment(deleteTarget.record.id);
        setEnrollments((prev) => prev.filter((item) => item.id !== deletedId));
        toast.success(
          `Unenrolled from "${
            deleteTarget.record.courses?.title ?? 'course'
          }".`
        );
      }

      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete record.';
      setDeleteError(message);
      toast.error(message);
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
    <div className="min-w-0 space-y-6">
      {/* Header with User Info, Role Badge & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h1 className="break-words text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
              Welcome back, {fullName}!
            </h1>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-100 px-3 py-0.5 text-xs font-semibold capitalize text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <UserCheck className="h-3.5 w-3.5" />
              {role}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
            <span className="break-all">{user.email}</span>
            <span className="hidden h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600 sm:inline-block"></span>
            <span className="break-all font-mono text-xs">UID: {user.id}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loadingData}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 sm:flex-initial"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`}
            />
            {loadingData ? 'Refreshing...' : 'Refresh'}
          </button>

          {role === 'instructor' && (
            <button
              type="button"
              onClick={() => setShowForm((prev) => !prev)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 sm:flex-initial"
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

      {/* Live Aggregated KPI Stats Row (with Skeleton Loaders) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loadingData ? (
          [1, 2, 3, 4].map((slot) => (
            <div
              key={slot}
              className="flex min-w-0 animate-pulse items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5"
            >
              <div className="h-7 w-7 shrink-0 rounded-lg bg-gray-200 dark:bg-gray-800" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-6 w-14 rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-800" />
              </div>
            </div>
          ))
        ) : role === 'instructor' ? (
          <>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
              <BookOpen className="h-6 w-6 shrink-0 text-blue-500" />
              <div className="min-w-0">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.totalCourses}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Total Courses ({summary.draftCourses} Draft)
                </p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />
              <div className="min-w-0">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.publishedCourses}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Published Courses
                </p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
              <Users className="h-6 w-6 shrink-0 text-indigo-500" />
              <div className="min-w-0">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.uniqueEnrolledStudents}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Enrolled Students ({summary.totalEnrollments} Total)
                </p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
              <Activity className="h-6 w-6 shrink-0 text-purple-500" />
              <div className="min-w-0">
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
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
              <BookOpen className="h-6 w-6 shrink-0 text-blue-500" />
              <div className="min-w-0">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.totalCourses}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Available Courses
                </p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
              <GraduationCap className="h-6 w-6 shrink-0 text-emerald-500" />
              <div className="min-w-0">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.totalEnrollments}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Enrolled ({summary.ongoingCount} Ongoing)
                </p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-purple-500" />
              <div className="min-w-0">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.completedCount}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Completed Courses
                </p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
              <Activity className="h-6 w-6 shrink-0 text-amber-500" />
              <div className="min-w-0">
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

      {/* Persistent Error Banner with Retry Action */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <div className="flex min-w-0 items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="break-words">{error}</span>
          </div>
          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loadingData}
            className="shrink-0 rounded-md border border-red-300 px-2.5 py-1 text-xs font-medium hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:hover:bg-red-900/50"
          >
            Retry
          </button>
        </div>
      )}

      {/* Dynamic Recharts Analytics Section */}
      <div id="analytics" className="scroll-mt-20">
        <CourseCharts
          role={role}
          analytics={analytics}
          loading={loadingData}
          error={error}
          onRetry={loadDashboardData}
          onEmptyAction={
            role === 'instructor'
              ? handleStartCreateCourse
              : handleBrowseCourses
          }
          emptyActionLabel={
            role === 'instructor'
              ? 'Create Your First Course'
              : 'Browse Available Courses'
          }
        />
      </div>

      {/* Instructor Create Course Form */}
      {role === 'instructor' && showForm && (
        <div id="create-course-form" className="scroll-mt-20">
          <CreateCourseForm onCourseCreated={handleCourseCreated} />
        </div>
      )}

      {/* Student Enrolled Courses (with Skeleton & Empty State) */}
      {role === 'student' && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            My Enrolled Courses ({enrollments.length})
          </h2>

          {loadingData ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2].map((slot) => (
                <div
                  key={slot}
                  className="animate-pulse space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 space-y-2">
                      <div className="h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
                      <div className="h-3 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />
                    </div>
                    <div className="h-5 w-12 rounded-full bg-gray-200 dark:bg-gray-800" />
                  </div>
                  <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                    <div className="h-7 w-24 rounded-lg bg-gray-200 dark:bg-gray-800" />
                    <div className="h-7 w-20 rounded-lg bg-gray-200 dark:bg-gray-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : enrollments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-950">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <GraduationCap className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">
                No enrolled courses yet
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
                You haven&apos;t enrolled in any courses yet. Explore the
                available catalog below to start tracking your learning
                progress.
              </p>
              <button
                type="button"
                onClick={handleBrowseCourses}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                <Compass className="h-4 w-4" />
                Browse Available Courses
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {enrollments.map((enrollment) => (
                <div
                  key={enrollment.id}
                  className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-gray-900 dark:text-white">
                        {enrollment.courses?.title ?? 'Enrolled Course'}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {enrollment.courses?.category ?? 'Course'} &bull;{' '}
                        {enrollment.completed_lessons} /{' '}
                        {enrollment.courses?.total_lessons ?? 0} lessons
                        completed
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        enrollment.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                      }`}
                    >
                      {enrollment.progress_percent}%
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                    <button
                      type="button"
                      onClick={() => setEditingEnrollment(enrollment)}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit Progress
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteEnrollmentModal(enrollment)}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Unenroll
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Role-Based Courses Grid */}
      <section id="courses" className="scroll-mt-20 space-y-4">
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
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="animate-pulse overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950"
              >
                <div className="h-32 w-full bg-gray-200 dark:bg-gray-800" />
                <div className="space-y-3 p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div className="h-5 w-28 rounded bg-gray-200 dark:bg-gray-800" />
                    <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-gray-800" />
                  </div>
                  <div className="h-5 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-full rounded bg-gray-200 dark:bg-gray-800" />
                    <div className="h-3 w-5/6 rounded bg-gray-200 dark:bg-gray-800" />
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3.5 dark:border-gray-800 sm:px-5">
                  <div className="h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-7 w-20 rounded-lg bg-gray-200 dark:bg-gray-800" />
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-950 sm:p-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">
              {role === 'instructor'
                ? 'No courses created yet'
                : 'No published courses available'}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
              {role === 'instructor'
                ? 'Start by creating your first course to publish lessons and track student enrollments.'
                : 'No courses are published right now. Refresh the catalog or check back once an instructor publishes new courses.'}
            </p>
            <div className="mt-4 flex justify-center">
              {role === 'instructor' ? (
                <button
                  type="button"
                  onClick={handleStartCreateCourse}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" />
                  Create Your First Course
                </button>
              ) : (
                <button
                  type="button"
                  onClick={loadDashboardData}
                  disabled={loadingData}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh Catalog
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {courses.map((course) => {
              const isEnrolled = enrolledCourseIds.has(course.id);
              const isOwner =
                role === 'instructor' && course.created_by === user.id;
              const showThumbnail =
                Boolean(course.thumbnail_url) && !failedThumbnails[course.id];
              const isEnrollingThis = enrollingId === course.id;

              return (
                <article
                  key={course.id}
                  className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:border-blue-500/40 dark:border-gray-800 dark:bg-gray-950"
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

                    <div className="p-4 sm:p-5">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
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

                      <h3 className="break-words text-base font-semibold text-gray-900 dark:text-white">
                        {course.title}
                      </h3>

                      <p className="mt-1.5 line-clamp-2 text-xs text-gray-600 dark:text-gray-400">
                        {course.description || 'No description provided.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-3.5 dark:border-gray-800 sm:px-5">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {course.total_lessons} Lessons &bull; {course.difficulty}
                    </span>

                    {isOwner && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingCourse(course)}
                          disabled={isDeleting}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteCourseModal(course)}
                          disabled={isDeleting}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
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
                          disabled={enrollingId !== null}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isEnrollingThis && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          {isEnrollingThis ? 'Enrolling...' : 'Enroll Now'}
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
