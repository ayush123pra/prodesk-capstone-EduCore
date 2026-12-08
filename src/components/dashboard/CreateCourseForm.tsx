'use client';

import { useState } from 'react';
import { createCourse } from '@/services/courses';
import type {
  Course,
  CourseDifficulty,
  CourseStatus,
  CreateCourseInput,
} from '@/types/database';
import {
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';

interface CreateCourseFormProps {
  onCourseCreated: (course: Course) => void;
}

const CATEGORIES = [
  'Web Development',
  'Data Structures & Algorithms',
  'Database Systems',
  'Artificial Intelligence',
  'Cloud & DevOps',
  'Computer Networks',
];

const INITIAL_STATE: CreateCourseInput = {
  title: '',
  description: '',
  category: 'Web Development',
  difficulty: 'Beginner',
  total_lessons: 8,
  thumbnail_url: '',
  status: 'published',
};

export default function CreateCourseForm({
  onCourseCreated,
}: CreateCourseFormProps) {
  const [formData, setFormData] = useState<CreateCourseInput>(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const updateField = <K extends keyof CreateCourseInput>(
    field: K,
    value: CreateCourseInput[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError(null);
    if (serverError) setServerError(null);
    if (successMessage) setSuccessMessage(null);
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
    setValidationError(null);
    setServerError(null);
    setSuccessMessage(null);

    const clientError = validateForm();
    if (clientError) {
      setValidationError(clientError);
      return;
    }

    try {
      setSubmitting(true);
      const savedCourse = await createCourse(formData);
      onCourseCreated(savedCourse);
      setSuccessMessage(
        `Course "${savedCourse.title}" saved to Supabase (${savedCourse.status}).`
      );
      setFormData(INITIAL_STATE);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unexpected error saving course.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950"
    >
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Create New Course
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Publish a new course or save it as a private draft in Supabase
        </p>
      </div>

      {validationError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="course-title"
            className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
          >
            Course Title <span className="text-red-500">*</span>
          </label>
          <input
            id="course-title"
            type="text"
            required
            disabled={submitting}
            value={formData.title}
            onChange={(e) => updateField('title', e.target.value)}
            placeholder="e.g., Full-Stack Next.js & Supabase"
            className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="course-category"
            className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
          >
            Category <span className="text-red-500">*</span>
          </label>
          <select
            id="course-category"
            disabled={submitting}
            value={formData.category}
            onChange={(e) => updateField('category', e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="course-difficulty"
            className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
          >
            Difficulty Level
          </label>
          <select
            id="course-difficulty"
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
            htmlFor="course-status"
            className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
          >
            Course Status <span className="text-red-500">*</span>
          </label>
          <select
            id="course-status"
            disabled={submitting}
            value={formData.status}
            onChange={(e) =>
              updateField('status', e.target.value as CourseStatus)
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="published">Published (Visible to Students)</option>
            <option value="draft">Draft (Private to Instructor)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="course-lessons"
            className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
          >
            Total Lessons <span className="text-red-500">*</span>
          </label>
          <input
            id="course-lessons"
            type="number"
            min={1}
            max={500}
            required
            disabled={submitting}
            value={formData.total_lessons}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              updateField('total_lessons', Number.isNaN(parsed) ? 0 : parsed);
            }}
            className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="course-thumbnail"
            className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
          >
            Thumbnail Image URL (Optional)
          </label>
          <div className="relative">
            <input
              id="course-thumbnail"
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
            htmlFor="course-description"
            className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
          >
            Course Description
          </label>
          <textarea
            id="course-description"
            rows={3}
            disabled={submitting}
            value={formData.description ?? ''}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Describe what learners will build and master in this course..."
            className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
          />
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving to Supabase...
            </>
          ) : (
            <>
              <PlusCircle className="h-4 w-4" />
              Save Course
            </>
          )}
        </button>
      </div>
    </form>
  );
}