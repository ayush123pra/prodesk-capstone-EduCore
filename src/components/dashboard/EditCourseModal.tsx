'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { updateCourse } from '@/services/courses';
import type {
  Course,
  CourseDifficulty,
  CourseStatus,
  UpdateCourseInput,
} from '@/types/database';
import {
  AlertCircle,
  Image as ImageIcon,
  Loader2,
  Save,
  X,
} from 'lucide-react';

interface EditCourseModalProps {
  course: Course | null;
  onClose: () => void;
  onCourseUpdated: (updatedCourse: Course) => void;
}

const CATEGORIES = [
  'Web Development',
  'Data Structures & Algorithms',
  'Database Systems',
  'Artificial Intelligence',
  'Cloud & DevOps',
  'Computer Networks',
];

const VALID_DIFFICULTIES: CourseDifficulty[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

function normalizeDifficulty(value: string): CourseDifficulty {
  return VALID_DIFFICULTIES.includes(value as CourseDifficulty)
    ? (value as CourseDifficulty)
    : 'Beginner';
}

function buildInitialFormData(course: Course | null): UpdateCourseInput {
  if (!course) {
    return {
      title: '',
      description: '',
      category: 'Web Development',
      difficulty: 'Beginner',
      total_lessons: 1,
      thumbnail_url: '',
      status: 'published',
    };
  }

  return {
    title: course.title,
    description: course.description ?? '',
    category: course.category,
    difficulty: normalizeDifficulty(course.difficulty),
    total_lessons: course.total_lessons,
    thumbnail_url: course.thumbnail_url ?? '',
    status: course.status,
  };
}

export default function EditCourseModal({
  course,
  onClose,
  onCourseUpdated,
}: EditCourseModalProps) {
  const [formData, setFormData] = useState<UpdateCourseInput>(() =>
    buildInitialFormData(course)
  );
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (!course) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [course, submitting, onClose]);

  if (!course) return null;

  const categoryOptions = CATEGORIES.includes(formData.category)
    ? CATEGORIES
    : [formData.category, ...CATEGORIES];

  const updateField = <K extends keyof UpdateCourseInput>(
    field: K,
    value: UpdateCourseInput[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError(null);
    if (serverError) setServerError(null);
  };

  const validateForm = (): string | null => {
    const trimmedTitle = formData.title.trim();
    if (!trimmedTitle) {
      return 'Course title is required.';
    }
    if (trimmedTitle.length < 3) {
      return 'Course title must be at least 3 characters long.';
    }
    if (trimmedTitle.length > 120) {
      return 'Course title must be 120 characters or fewer.';
    }
    if (!formData.category.trim()) {
      return 'Please select a course category.';
    }
    if (
      !Number.isInteger(formData.total_lessons) ||
      formData.total_lessons < 1 ||
      formData.total_lessons > 500
    ) {
      return 'Total lessons must be a whole number between 1 and 500.';
    }
    if (formData.thumbnail_url && formData.thumbnail_url.trim().length > 0) {
      try {
        const parsed = new URL(formData.thumbnail_url.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          return 'Thumbnail URL must start with http:// or https://.';
        }
      } catch {
        return 'Please enter a valid thumbnail image URL.';
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setValidationError(null);
    setServerError(null);

    const clientError = validateForm();
    if (clientError) {
      setValidationError(clientError);
      toast.warning(clientError);
      return;
    }

    try {
      setSubmitting(true);
      const updated = await updateCourse(course.id, formData);
      onCourseUpdated(updated);
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unexpected error updating course.';
      setServerError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-course-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 shadow-2xl dark:border-gray-800 dark:bg-gray-950 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="edit-course-modal-title"
              className="text-lg font-semibold text-gray-900 dark:text-white"
            >
              Edit Course
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Update course fields in Supabase PostgreSQL (ID:{' '}
              <span className="break-all font-mono">{course.id}</span>)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="shrink-0 rounded-lg p-1.5 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {validationError && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="break-words">{validationError}</span>
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="break-words">{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="edit-course-title"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Course Title <span className="text-red-500">*</span>
              </label>
              <input
                id="edit-course-title"
                type="text"
                required
                disabled={submitting}
                value={formData.title}
                onChange={(e) => updateField('title', e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="edit-course-category"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Category <span className="text-red-500">*</span>
              </label>
              <select
                id="edit-course-category"
                disabled={submitting}
                value={formData.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-course-difficulty"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Difficulty Level
              </label>
              <select
                id="edit-course-difficulty"
                disabled={submitting}
                value={formData.difficulty}
                onChange={(e) =>
                  updateField('difficulty', e.target.value as CourseDifficulty)
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-course-status"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Course Status <span className="text-red-500">*</span>
              </label>
              <select
                id="edit-course-status"
                disabled={submitting}
                value={formData.status}
                onChange={(e) =>
                  updateField('status', e.target.value as CourseStatus)
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="published">
                  Published (Visible to Students)
                </option>
                <option value="draft">Draft (Private to Instructor)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-course-lessons"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Total Lessons <span className="text-red-500">*</span>
              </label>
              <input
                id="edit-course-lessons"
                type="number"
                min={1}
                max={500}
                required
                disabled={submitting}
                value={formData.total_lessons}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  updateField(
                    'total_lessons',
                    Number.isNaN(parsed) ? 0 : parsed
                  );
                }}
                className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="edit-course-thumbnail"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Thumbnail Image URL (Optional)
              </label>
              <div className="relative">
                <input
                  id="edit-course-thumbnail"
                  type="url"
                  disabled={submitting}
                  value={formData.thumbnail_url ?? ''}
                  onChange={(e) => updateField('thumbnail_url', e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full rounded-lg border border-gray-300 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
                />
                <ImageIcon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              </div>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="edit-course-description"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Course Description
              </label>
              <textarea
                id="edit-course-description"
                rows={3}
                disabled={submitting}
                value={formData.description ?? ''}
                onChange={(e) => updateField('description', e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="w-full justify-center rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
