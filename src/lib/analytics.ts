import type { Course, Enrollment, UserRole } from '@/types/database';

export interface SummaryMetrics {
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  totalEnrollments: number;
  uniqueEnrolledStudents: number;
  completedCount: number;
  ongoingCount: number;
  averageProgress: number;
}

export interface EnrollmentDistributionPoint {
  courseId: string;
  label: string;
  fullTitle: string;
  count: number;
  averageProgress: number;
}

export interface CompletionStatusPoint {
  name: 'Completed' | 'Ongoing';
  value: number;
}

export interface EnrollmentTrendPoint {
  dateKey: string;
  dateLabel: string;
  enrollments: number;
}

export interface DashboardAnalytics {
  summary: SummaryMetrics;
  enrollmentDistribution: EnrollmentDistributionPoint[];
  completionBreakdown: CompletionStatusPoint[];
  enrollmentTrends: EnrollmentTrendPoint[];
}

function truncateTitle(title: string, maxLength = 18): string {
  const clean = title.trim();
  return clean.length > maxLength ? `${clean.slice(0, maxLength - 1)}…` : clean;
}

function toLocalDateKey(isoTimestamp: string): string | null {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  if (!year || !month || !day) return dateKey;
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

// 1. KPI Summary Metrics using reduce()
export function calculateSummaryMetrics(
  courses: Course[],
  enrollments: Enrollment[]
): SummaryMetrics {
  const courseCounts = courses.reduce(
    (acc, course) => {
      if (course.status === 'published') {
        acc.published += 1;
      } else if (course.status === 'draft') {
        acc.draft += 1;
      }
      return acc;
    },
    { published: 0, draft: 0 }
  );

  const enrollmentStats = enrollments.reduce(
    (acc, enrollment) => {
      acc.studentIds.add(enrollment.user_id);
      acc.progressSum += Number(enrollment.progress_percent) || 0;
      if (enrollment.status === 'completed') {
        acc.completed += 1;
      } else {
        acc.ongoing += 1;
      }
      return acc;
    },
    {
      studentIds: new Set<string>(),
      progressSum: 0,
      completed: 0,
      ongoing: 0,
    }
  );

  const totalEnrollments = enrollments.length;
  const averageProgress =
    totalEnrollments > 0
      ? Math.round(enrollmentStats.progressSum / totalEnrollments)
      : 0;

  return {
    totalCourses: courses.length,
    publishedCourses: courseCounts.published,
    draftCourses: courseCounts.draft,
    totalEnrollments,
    uniqueEnrolledStudents: enrollmentStats.studentIds.size,
    completedCount: enrollmentStats.completed,
    ongoingCount: enrollmentStats.ongoing,
    averageProgress,
  };
}

// 2. Bar Chart Data using reduce() + map(): Course Enrollment Distribution
export function calculateCourseEnrollmentDistribution(
  courses: Course[],
  enrollments: Enrollment[],
  role: UserRole
): EnrollmentDistributionPoint[] {
  const grouped = enrollments.reduce<
    Record<string, { count: number; progressSum: number; title?: string }>
  >((acc, enrollment) => {
    const current = acc[enrollment.course_id] ?? {
      count: 0,
      progressSum: 0,
      title: enrollment.courses?.title,
    };
    acc[enrollment.course_id] = {
      count: current.count + 1,
      progressSum:
        current.progressSum + (Number(enrollment.progress_percent) || 0),
      title: enrollment.courses?.title ?? current.title,
    };
    return acc;
  }, {});

  const targetCourses =
    role === 'student'
      ? courses.filter((course) => Boolean(grouped[course.id]))
      : courses;

  return targetCourses.map((course) => {
    const stats = grouped[course.id] ?? { count: 0, progressSum: 0 };
    return {
      courseId: course.id,
      label: truncateTitle(course.title),
      fullTitle: course.title,
      count: stats.count,
      averageProgress:
        stats.count > 0 ? Math.round(stats.progressSum / stats.count) : 0,
    };
  });
}

// 3. Pie Chart Data using reduce(): Completed vs. Ongoing Learning
export function calculateCompletedVsOngoing(
  enrollments: Enrollment[]
): CompletionStatusPoint[] {
  if (enrollments.length === 0) return [];

  const totals = enrollments.reduce(
    (acc, enrollment) => {
      if (enrollment.status === 'completed') {
        acc.completed += 1;
      } else {
        acc.ongoing += 1;
      }
      return acc;
    },
    { completed: 0, ongoing: 0 }
  );

  return [
    { name: 'Completed', value: totals.completed },
    { name: 'Ongoing', value: totals.ongoing },
  ];
}

// 4. Line Chart Data using reduce() + map(): Daily Enrollment Trends Over Time
export function calculateEnrollmentTrends(
  enrollments: Enrollment[]
): EnrollmentTrendPoint[] {
  if (enrollments.length === 0) return [];

  const countsByDate = enrollments.reduce<Record<string, number>>(
    (acc, enrollment) => {
      const key = toLocalDateKey(enrollment.enrolled_at);
      if (!key) return acc;
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    },
    {}
  );

  return Object.keys(countsByDate)
    .sort()
    .map((dateKey) => ({
      dateKey,
      dateLabel: formatDateLabel(dateKey),
      enrollments: countsByDate[dateKey],
    }));
}

// Combined entry point used by DashboardPage
export function buildDashboardAnalytics(
  courses: Course[],
  enrollments: Enrollment[],
  role: UserRole
): DashboardAnalytics {
  return {
    summary: calculateSummaryMetrics(courses, enrollments),
    enrollmentDistribution: calculateCourseEnrollmentDistribution(
      courses,
      enrollments,
      role
    ),
    completionBreakdown: calculateCompletedVsOngoing(enrollments),
    enrollmentTrends: calculateEnrollmentTrends(enrollments),
  };
}