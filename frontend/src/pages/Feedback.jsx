import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../services/api';
import Navbar from '../components/Navbar';
import { FieldError, FormAlert } from '../components/FormFeedback';
import { getApiErrorMessage, toSafeArray } from '../utils/errors';
import { hasErrors, LIMITS, validateFeedback } from '../utils/validation';

const fetchFeedbackList = async () => {
  const response = await API.get('/api/feedback');
  return toSafeArray(response?.data);
};

const formatTimestamp = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
};

const clampRating = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(5, Math.max(0, Math.round(parsed)));
};

function Feedback() {
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadFeedback = useCallback(async () => {
    setLoading(true);

    try {
      const items = await fetchFeedbackList();
      if (!mountedRef.current) return;
      setFeedbackList(items);
      setError('');
    } catch (err) {
      if (!mountedRef.current) return;
      setError(getApiErrorMessage(err, 'Unable to load feedback.'));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => {
      await loadFeedback();
    };
    run();
  }, [loadFeedback]);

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

      if (!mountedRef.current) return;
      setMessage('');
      setRating(5);
      setSuccess('Your feedback was submitted successfully.');
      await loadFeedback();
    } catch (err) {
      if (!mountedRef.current) return;
      setError(getApiErrorMessage(err, 'Unable to submit feedback.'));
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 dark:bg-[#121212] dark:text-white">
      <Navbar />
      <div className="mx-auto max-w-3xl p-4 sm:p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Share Your Feedback</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
              Help us improve DecisionHub.
            </p>
          </div>

          <Link
            to="/dashboard"
            className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700"
          >
            Back
          </Link>
        </div>

        <div className="bg-white dark:bg-[#1e1e1e] rounded-2xl p-6 shadow-sm mb-8">
          <form onSubmit={handleSubmit} noValidate>
            <h2 className="text-xl font-semibold mb-4">
              How would you rate your experience?
            </h2>

            <div
              className="flex gap-3 mb-6"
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
                  className={`text-3xl transition ${
                    rating >= value
                      ? 'text-yellow-400'
                      : 'text-gray-300 dark:text-gray-600'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
            <FieldError id="feedback-rating-error" message={fieldErrors.rating} />

            <label htmlFor="feedback-page-message" className="block font-medium mb-2">
              Your feedback
            </label>

            <textarea
              id="feedback-page-message"
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setFieldErrors((current) => ({ ...current, message: '' }));
                setError('');
              }}
              placeholder="Tell us about your experience..."
              rows={5}
              maxLength={LIMITS.feedbackMax}
              aria-invalid={Boolean(fieldErrors.message)}
              aria-describedby={
                fieldErrors.message ? 'feedback-message-error' : undefined
              }
              className={`w-full rounded-xl border bg-gray-50 dark:bg-[#121212] p-4 outline-none focus:ring-2 focus:ring-yellow-400 ${
                fieldErrors.message
                  ? 'border-red-500'
                  : 'border-gray-300 dark:border-gray-700'
              }`}
            />
            <FieldError id="feedback-message-error" message={fieldErrors.message} />

            <p className="text-xs text-gray-500 mt-2 text-right">
              {message.length}/{LIMITS.feedbackMax} characters
            </p>

            <div className="mt-3">
              <FormAlert type="error" message={error} onDismiss={() => setError('')} />
              <FormAlert type="success" message={success} onDismiss={() => setSuccess('')} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-xl bg-yellow-400 text-black font-bold py-3 hover:bg-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-2xl font-bold">Your Previous Feedback</h2>
            {!loading && error && (
              <button
                type="button"
                onClick={loadFeedback}
                className="rounded-lg bg-gray-800 px-3 py-1.5 text-xs font-bold text-amber-400 hover:bg-gray-700"
              >
                Retry
              </button>
            )}
          </div>

          {loading ? (
            <p className="text-gray-500">Loading feedback...</p>
          ) : error && feedbackList.length === 0 ? (
            <p role="alert" className="text-red-500 text-sm">
              {error}
            </p>
          ) : feedbackList.length === 0 ? (
            <p className="text-gray-500">You haven't submitted feedback yet.</p>
          ) : (
            <div className="space-y-4">
              {feedbackList.map((item, index) => {
                const itemRating = clampRating(item?.rating);
                return (
                  <div
                    key={item?.id ?? index}
                    className="bg-white dark:bg-[#1e1e1e] rounded-xl p-5 shadow-sm"
                  >
                    <div className="text-yellow-400 text-xl mb-2">
                      {'★'.repeat(itemRating)}
                      <span className="text-gray-300 dark:text-gray-600">
                        {'★'.repeat(5 - itemRating)}
                      </span>
                    </div>

                    <p className="text-gray-700 dark:text-gray-300">
                      {item?.message || ''}
                    </p>

                    <p className="text-xs text-gray-500 mt-3">
                      {formatTimestamp(item?.createdAt)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Feedback;
