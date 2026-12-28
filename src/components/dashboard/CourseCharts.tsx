'use client';

import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  buildDashboardAnalytics,
  type DashboardAnalytics,
} from '@/lib/analytics';
import type { Course, Enrollment, UserRole } from '@/types/database';
import {
  AlertCircle,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
} from 'lucide-react';

interface CourseChartsProps {
  role?: UserRole;
  analytics?: DashboardAnalytics;
  courses?: Course[];
  enrollments?: Enrollment[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onEmptyAction?: () => void;
  emptyActionLabel?: string;
}

const PIE_COLORS: Record<'Completed' | 'Ongoing', string> = {
  Completed: '#10b981',
  Ongoing: '#3b82f6',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#0f172a',
  border: '1px solid #1e293b',
  borderRadius: '8px',
  color: '#f8fafc',
  fontSize: '12px',
};

export default function CourseCharts({
  role = 'student',
  analytics,
  courses = [],
  enrollments = [],
  loading = false,
  error = null,
  onRetry,
  onEmptyAction,
  emptyActionLabel,
}: CourseChartsProps) {
  const computedAnalytics = useMemo(
    () => analytics ?? buildDashboardAnalytics(courses, enrollments, role),
    [analytics, courses, enrollments, role]
  );

  const { enrollmentDistribution, completionBreakdown, enrollmentTrends } =
    computedAnalytics;

  if (loading) {
    return (
      <section className="space-y-4" aria-busy="true">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Analytics &amp; Insights
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Calculating live metrics from Supabase...
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Bar Chart Skeleton */}
          <div className="min-w-0 animate-pulse rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
            <div className="mb-4 space-y-2">
              <div className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-3 w-64 max-w-full rounded bg-gray-200 dark:bg-gray-800" />
            </div>
            <div className="flex h-64 items-end justify-around gap-3 rounded-lg border border-gray-100 px-6 pb-6 pt-10 dark:border-gray-800">
              <div className="h-24 w-10 rounded-t bg-gray-200 dark:bg-gray-800" />
              <div className="h-40 w-10 rounded-t bg-gray-200 dark:bg-gray-800" />
              <div className="h-32 w-10 rounded-t bg-gray-200 dark:bg-gray-800" />
              <div className="h-48 w-10 rounded-t bg-gray-200 dark:bg-gray-800" />
            </div>
          </div>

          {/* Donut Chart Skeleton */}
          <div className="min-w-0 animate-pulse rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
            <div className="mb-4 space-y-2">
              <div className="h-4 w-52 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-3 w-64 max-w-full rounded bg-gray-200 dark:bg-gray-800" />
            </div>
            <div className="flex h-64 flex-col items-center justify-center gap-4 rounded-lg border border-gray-100 dark:border-gray-800">
              <div className="h-36 w-36 rounded-full border-[18px] border-gray-200 dark:border-gray-800" />
              <div className="flex gap-4">
                <div className="h-3 w-16 rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-16 rounded bg-gray-200 dark:bg-gray-800" />
              </div>
            </div>
          </div>

          {/* Line Chart Skeleton */}
          <div className="min-w-0 animate-pulse rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5 lg:col-span-2">
            <div className="mb-4 space-y-2">
              <div className="h-4 w-44 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-3 w-64 max-w-full rounded bg-gray-200 dark:bg-gray-800" />
            </div>
            <div className="flex h-64 flex-col justify-between rounded-lg border border-gray-100 p-6 dark:border-gray-800">
              <div className="h-px w-full bg-gray-200 dark:bg-gray-800" />
              <div className="h-px w-full bg-gray-200 dark:bg-gray-800" />
              <div className="h-px w-full bg-gray-200 dark:bg-gray-800" />
              <div className="h-px w-full bg-gray-200 dark:bg-gray-800" />
              <div className="flex justify-between pt-2">
                <div className="h-3 w-12 rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-12 rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-12 rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-12 rounded bg-gray-200 dark:bg-gray-800" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span className="break-words">
              Unable to load analytics charts: {error}
            </span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50 dark:border-red-800 dark:bg-gray-900 dark:text-red-300 dark:hover:bg-red-950/60"
            >
              Retry Analytics
            </button>
          )}
        </div>
      </section>
    );
  }

  const barTitle =
    role === 'instructor'
      ? 'Course Enrollment Distribution'
      : 'Learning Progress by Course (%)';
  const barSubtitle =
    role === 'instructor'
      ? 'Total student enrollments across each course you own'
      : 'Completion percentage for each of your enrolled courses';
  const barDataKey = role === 'instructor' ? 'count' : 'averageProgress';
  const barSeriesName =
    role === 'instructor' ? 'Enrollments' : 'Progress (%)';

  const pieTitle =
    role === 'instructor'
      ? 'Completed vs. Ongoing Enrollments'
      : 'Completed vs. Ongoing Courses';
  const pieSubtitle =
    role === 'instructor'
      ? 'Learning completion status across students in your courses'
      : 'Breakdown of your finished and active enrollments';

  const lineTitle =
    role === 'instructor'
      ? 'Enrollment Trends Over Time'
      : 'My Enrollment Activity Over Time';
  const lineSubtitle =
    role === 'instructor'
      ? 'Daily student enrollments recorded on your courses'
      : 'Daily count of courses you enrolled in';

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Analytics &amp; Insights
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {role === 'instructor'
            ? 'Live metrics aggregated from your owned courses and student enrollments'
            : 'Live metrics aggregated from your personal learning enrollments'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 1. BAR CHART */}
        <div className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 shrink-0 text-blue-500" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                {barTitle}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {barSubtitle}
              </p>
            </div>
          </div>

          {enrollmentDistribution.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 px-4 text-center dark:border-gray-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-500 dark:bg-blue-950/60">
                <BarChart3 className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                No course distribution data yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-gray-500 dark:text-gray-400">
                {role === 'instructor'
                  ? 'Create a course to track enrollments here.'
                  : 'Enroll in a published course to track your progress.'}
              </p>
              {onEmptyAction && emptyActionLabel && (
                <button
                  type="button"
                  onClick={onEmptyAction}
                  className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60"
                >
                  {emptyActionLabel}
                </button>
              )}
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={enrollmentDistribution}
                  margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#374151"
                    opacity={0.25}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={role === 'student' ? [0, 100] : [0, 'auto']}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: '#f8fafc' }}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullTitle ?? ''
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey={barDataKey}
                    name={barSeriesName}
                    fill="#3b82f6"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                    isAnimationActive={false}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. PIE CHART */}
        <div className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <PieChartIcon className="h-5 w-5 shrink-0 text-emerald-500" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                {pieTitle}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {pieSubtitle}
              </p>
            </div>
          </div>

          {completionBreakdown.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 px-4 text-center dark:border-gray-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-950/60">
                <PieChartIcon className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                No enrollment status data yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-gray-500 dark:text-gray-400">
                {role === 'instructor'
                  ? 'Appears once students enroll in your published courses.'
                  : 'Enroll in a course and update lesson progress to view status.'}
              </p>
              {role === 'student' && onEmptyAction && emptyActionLabel && (
                <button
                  type="button"
                  onClick={onEmptyAction}
                  className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                >
                  {emptyActionLabel}
                </button>
              )}
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={completionBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius="42%"
                    outerRadius="70%"
                    paddingAngle={3}
                    isAnimationActive={false}

                  >
                    {completionBreakdown.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          PIE_COLORS[entry.name as keyof typeof PIE_COLORS] ??
                          '#3b82f6'
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 3. LINE CHART */}
        <div className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 shrink-0 text-purple-500" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                {lineTitle}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {lineSubtitle}
              </p>
            </div>
          </div>

          {enrollmentTrends.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 px-4 text-center dark:border-gray-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-50 text-purple-500 dark:bg-purple-950/60">
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                No enrollment trend data yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-gray-500 dark:text-gray-400">
                Daily enrollment history will plot automatically as enrollments
                are saved.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={enrollmentTrends}
                  margin={{ top: 10, right: 20, left: -12, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#374151"
                    opacity={0.25}
                  />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="enrollments"
                    name="Daily Enrollments"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#8b5cf6' }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}

                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
