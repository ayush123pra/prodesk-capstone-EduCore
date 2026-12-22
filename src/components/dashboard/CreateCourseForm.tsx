'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { createCourse } from '@/services/courses';
import type {
  Course,
  CourseDifficulty,
  CourseStatus,
  CreateCourseInput,
} from '@/types/database';
import {
  PlusCircle,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
  Sparkles,
  Check,
  X,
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

  // Gemini AI Description Improvement State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);

  const updateField = <K extends keyof CreateCourseInput>(
    field: K,
    value: CreateCourseInput[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError(null);
    if (serverError) setServerError(null);
    if (field === 'description' && aiError) {
      setAiError(null);
    }
  };

  const handleImproveDescription = async () => {
    if (aiLoading || submitting) return;

    const currentDescription = (formData.description ?? '').trim();
    setAiError(null);

    if (!currentDescription) {
      const msg =
        'Please enter a draft course description before clicking "Improve with AI".';
      setAiError(msg);
      toast.warning(msg);
      return;
    }

    try {
      setAiLoading(true);
      const response = await fetch('/api/ai/improve-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: currentDescription,
          title: formData.title,
          category: formData.category,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        improvedText?: string;
        error?: string;
      };

      if (!response.ok || !payload.improvedText) {
        const msg =
          payload.error || 'Could not improve description. Please try again.';
        setAiError(msg);
        toast.error(msg);
        return;
      }

      setAiSuggestion(payload.improvedText);
      toast.success(
        'AI suggestion generated! Review and click "Accept & Use" to apply.'
      );
    } catch {
      const msg =
        'Network error while contacting AI service. Check your connection and try again.';
      setAiError(msg);
      toast.error(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAcceptSuggestion = () => {
    if (!aiSuggestion) return;
    setFormData((prev) => ({ ...prev, description: aiSuggestion }));
    setAiSuggestion(null);
    setAiError(null);
    toast.success(
      'Improved description applied. You can edit it before saving.'
    );
  };

  const handleDiscardSuggestion = () => {
    setAiSuggestion(null);
    toast.info('AI suggestion discarded.');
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
    if (submitting || aiLoading) return;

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
      const savedCourse = await createCourse(formData);
      onCourseCreated(savedCourse);
      setFormData(INITIAL_STATE);
      setAiSuggestion(null);
      setAiError(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unexpected error saving course.';
      setServerError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-6"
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
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="course-description"
              className="block text-xs font-medium text-gray-700 dark:text-gray-300"
            >
              Course Description
            </label>
            <button
              type="button"
              onClick={handleImproveDescription}
              disabled={aiLoading || submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Improving...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Improve with AI
                </>
              )}
            </button>
          </div>

          <textarea
            id="course-description"
            rows={3}
            disabled={submitting || aiLoading}
            value={formData.description ?? ''}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Describe what learners will build and master in this course..."
            className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
          />

          {aiError && (
            <div
              role="alert"
              className="mt-2 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="break-words">{aiError}</span>
            </div>
          )}

          {aiSuggestion && (
            <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50/60 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/30">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI-Improved Description</span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm text-gray-800 dark:text-gray-200">
                {aiSuggestion}
              </p>
              <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleDiscardSuggestion}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 sm:w-auto"
                >
                  <X className="h-3.5 w-3.5" />
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleAcceptSuggestion}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                >
                  <Check className="h-3.5 w-3.5" />
                  Accept &amp; Use
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={submitting || aiLoading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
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
