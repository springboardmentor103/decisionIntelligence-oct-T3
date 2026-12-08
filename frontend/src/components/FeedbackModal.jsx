import { useEffect, useRef, useState } from 'react';
import API from '../services/api';
import { FieldError, FormAlert } from './FormFeedback';
import { getApiErrorMessage } from '../utils/errors';
import { hasErrors, LIMITS, validateFeedback } from '../utils/validation';

const FeedbackModal = ({ onClose }) => {
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const closeTimerRef = useRef(null);

  useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    },
    []
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = validateFeedback({ rating, message });
    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError('Please fix the highlighted fields and try again.');
      setSuccess('');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    setFieldErrors({});

    try {
      await API.post('/api/feedback', {
        rating,
        message: message.trim(),
      });

      setSuccess('Your feedback was submitted successfully.');
      setMessage('');

      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        onClose();
      }, 1000);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to submit feedback.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-[#1e1e1e]">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2
              id="feedback-modal-title"
              className="text-xl font-bold text-gray-900 dark:text-white"
            >
              Share Your Feedback
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              How was your voting experience?
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <p className="mb-3 text-sm font-medium text-gray-900 dark:text-white">
            Rate your experience
          </p>

          <div
            className="mb-2 flex gap-3"
            role="group"
            aria-label="Rating from 1 to 5 stars"
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setRating(value);
                  setFieldErrors((current) => ({ ...current, rating: '' }));
                  setError('');
                }}
                aria-label={`Rate ${value} out of 5`}
                aria-pressed={rating === value}
                className={`text-3xl ${
                  rating >= value ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'
                }`}
              >
                ★
              </button>
            ))}
          </div>
          <FieldError id="feedback-modal-rating-error" message={fieldErrors.rating} />

          <label
            htmlFor="feedback-message"
            className="mb-2 mt-4 block text-sm font-medium text-gray-900 dark:text-white"
          >
            Your feedback
          </label>

          <textarea
            id="feedback-message"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setFieldErrors((current) => ({ ...current, message: '' }));
              setError('');
            }}
            placeholder="Tell us about your experience..."
            rows={4}
            maxLength={LIMITS.feedbackMax}
            aria-invalid={Boolean(fieldErrors.message)}
            aria-describedby={
              fieldErrors.message ? 'feedback-modal-message-error' : undefined
            }
            className={`w-full rounded-xl border p-4 outline-none focus:ring-2 focus:ring-yellow-400 ${
              fieldErrors.message
                ? 'border-red-500 bg-gray-50 dark:bg-[#121212] dark:border-red-600'
                : 'border-gray-300 bg-gray-50 text-gray-900 dark:border-gray-700 dark:bg-[#121212] dark:text-white'
            } placeholder:text-gray-500 dark:placeholder:text-gray-500`}
          />
          <FieldError id="feedback-modal-message-error" message={fieldErrors.message} />

          <p className="mt-2 text-right text-xs text-gray-600 dark:text-gray-500">
            {message.length}/{LIMITS.feedbackMax} characters
          </p>

          <div className="mt-3">
            <FormAlert type="error" message={error} onDismiss={() => setError('')} />
            <FormAlert type="success" message={success} onDismiss={() => setSuccess('')} />
          </div>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              Skip
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-yellow-400 py-3 text-sm font-bold text-black hover:bg-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FeedbackModal;
