'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { updateEnrollmentProgress } from '@/services/courses';
import type { Enrollment } from '@/types/database';
import { AlertCircle, Loader2, Save, X } from 'lucide-react';

interface EditEnrollmentModalProps {
  enrollment: Enrollment | null;
  onClose: () => void;
  onEnrollmentUpdated: (updatedEnrollment: Enrollment) => void;
}

export default function EditEnrollmentModal({
  enrollment,
  onClose,
  onEnrollmentUpdated,
}: EditEnrollmentModalProps) {
  const [completedLessons, setCompletedLessons] = useState<number>(
    enrollment?.completed_lessons ?? 0
  );
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (!enrollment) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enrollment, submitting, onClose]);

  if (!enrollment) return null;

  const totalLessons = Math.max(1, enrollment.courses?.total_lessons ?? 1);
  const previewPercent = Math.min(
    100,
    Math.max(0, Math.round((completedLessons / totalLessons) * 100))
  );
  const previewStatus =
    completedLessons >= totalLessons ? 'completed' : 'in_progress';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setValidationError(null);
    setServerError(null);

    if (
      !Number.isInteger(completedLessons) ||
      completedLessons < 0 ||
      completedLessons > totalLessons
    ) {
      const msg = `Completed lessons must be a whole number between 0 and ${totalLessons}.`;
      setValidationError(msg);
      toast.warning(msg);
      return;
    }

    try {
      setSubmitting(true);
      const updated = await updateEnrollmentProgress(enrollment.id, {
        completed_lessons: completedLessons,
        total_lessons: totalLessons,
      });
      onEnrollmentUpdated(updated);
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unexpected error updating enrollment progress.';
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
      aria-labelledby="edit-enrollment-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 shadow-2xl dark:border-gray-800 dark:bg-gray-950 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="edit-enrollment-modal-title"
              className="text-lg font-semibold text-gray-900 dark:text-white"
            >
              Update Learning Progress
            </h2>
            <p className="break-words text-xs text-gray-500 dark:text-gray-400">
              {enrollment.courses?.title ?? 'Enrolled Course'}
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
            className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="break-words">{validationError}</span>
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="break-words">{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="completed-lessons"
              className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
            >
              Completed Lessons (0 &ndash; {totalLessons})
            </label>
            <input
              id="completed-lessons"
              type="number"
              min={0}
              max={totalLessons}
              required
              disabled={submitting}
              value={completedLessons}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                setCompletedLessons(Number.isNaN(parsed) ? 0 : parsed);
                if (validationError) setValidationError(null);
                if (serverError) setServerError(null);
              }}
              className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-700 dark:text-white"
            />
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-gray-600 dark:text-gray-400">
                Computed Progress
              </span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {previewPercent}% ({previewStatus.replace('_', ' ')})
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${previewPercent}%` }}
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
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Progress
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
