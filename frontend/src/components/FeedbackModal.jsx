
import { useState } from 'react';
import API from '../services/api';

const FeedbackModal = ({ onClose }) => {
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!message.trim()) {
      setError('Please enter your feedback message.');
      return;
    }

    try {
      setSubmitting(true);

      await API.post('/api/feedback', {
        rating,
        message: message.trim(),
      });

      setSuccess('Your feedback was submitted successfully.');
      setMessage('');

      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to submit feedback.'
      );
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

        <form onSubmit={handleSubmit}>
          <p className="mb-3 text-sm font-medium text-gray-900 dark:text-white">
            Rate your experience
          </p>

          <div className="mb-6 flex gap-3">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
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

          <label
            htmlFor="feedback-message"
            className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
          >
            Your feedback
          </label>

          <textarea
            id="feedback-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us about your experience..."
            rows={4}
            maxLength={2000}
            className="w-full rounded-xl border border-gray-300 bg-gray-50 p-4 text-gray-900 outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-yellow-400 dark:border-gray-700 dark:bg-[#121212] dark:text-white dark:placeholder:text-gray-500"
          />

          <p className="mt-2 text-right text-xs text-gray-600 dark:text-gray-500">
            {message.length}/2000 characters
          </p>

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {success && (
            <p role="status" className="mt-3 text-sm text-green-400">
              {success}
            </p>
          )}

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
              className="flex-1 rounded-xl bg-yellow-400 py-3 text-sm font-bold text-black hover:bg-yellow-300 disabled:opacity-50"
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
