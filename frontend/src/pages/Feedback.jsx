
import { useEffect, useState } from 'react';
import API from '../services/api';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';

const fetchFeedbackList = async () => {
  const response = await API.get('/api/feedback');
  return response.data;
};

const feedbackErrorMessage = (err) =>
  err.response?.data?.message || 'Unable to load feedback.';

function Feedback() {
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadFeedback = async () => {
    setLoading(true);

    try {
      setFeedbackList(await fetchFeedbackList());
      setError('');
    } catch (err) {
      setError(feedbackErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbackList()
      .then((items) => {
        setFeedbackList(items);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        setError(feedbackErrorMessage(err));
        setLoading(false);
      });
  }, []);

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

      setMessage('');
      setRating(5);
      setSuccess('Your feedback was submitted successfully.');

      await loadFeedback();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to submit feedback.'
      );
    } finally {
      setSubmitting(false);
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
          <form onSubmit={handleSubmit}>

            <h2 className="text-xl font-semibold mb-4">
              How would you rate your experience?
            </h2>

            <div className="flex gap-3 mb-6">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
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

            <label className="block font-medium mb-2">
              Your feedback
            </label>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about your experience..."
              rows={5}
              maxLength={2000}
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-[#121212] p-4 outline-none focus:ring-2 focus:ring-yellow-400"
            />

            <p className="text-xs text-gray-500 mt-2 text-right">
              {message.length}/2000 characters
            </p>

            {error && (
              <p className="text-red-500 text-sm mt-3">{error}</p>
            )}

            {success && (
              <p className="text-green-500 text-sm mt-3">{success}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-xl bg-yellow-400 text-black font-bold py-3 hover:bg-yellow-300 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">
            Your Previous Feedback
          </h2>

          {loading ? (
            <p className="text-gray-500">Loading feedback...</p>
          ) : feedbackList.length === 0 ? (
            <p className="text-gray-500">You haven't submitted feedback yet.</p>
          ) : (
            <div className="space-y-4">
              {feedbackList.map((item) => (
                <div
                  key={item.id}
                  className="bg-white dark:bg-[#1e1e1e] rounded-xl p-5 shadow-sm"
                >
                  <div className="text-yellow-400 text-xl mb-2">
                    {'★'.repeat(item.rating)}
                    <span className="text-gray-300 dark:text-gray-600">
                      {'★'.repeat(5 - item.rating)}
                    </span>
                  </div>

                  <p className="text-gray-700 dark:text-gray-300">
                    {item.message}
                  </p>

                  <p className="text-xs text-gray-500 mt-3">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default Feedback;
