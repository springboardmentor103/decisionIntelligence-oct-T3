import { useEffect, useRef, useState } from 'react';
import CommentThread from './CommentThread';
import ModerationPanel from './ModerationPanel';
import discussionService, { getErrorMessage } from '../services/discussionService';
import { getCurrentUserId, isModerator } from '../utils/auth';
import { removeDeletedComments } from '../utils/comments';
import useTheme from '../context/useTheme';

const countComments = (nodes) =>
  (Array.isArray(nodes) ? nodes : []).reduce(
    (total, node) => total + 1 + countComments(node.replies),
    0
  );

const DiscussionSection = ({ decisionId, flagged = false, onDecisionFlagged }) => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);
  const [reportedIds, setReportedIds] = useState(() => new Set());

  const mountedRef = useRef(true);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const moderator = isModerator();
  const currentUserId = getCurrentUserId();

  const loadComments = async () => {
    try {
      const data = await discussionService.getComments(decisionId);
      if (mountedRef.current) {
        setComments(removeDeletedComments(data));
        setError('');
      }
    } catch (loadError) {
      if (mountedRef.current) {
        setError(getErrorMessage(loadError, 'Could not load comments.'));
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    discussionService
      .getComments(decisionId)
      .then((data) => {
        if (!mountedRef.current) return;
        setComments(removeDeletedComments(data));
        setError('');
        setLoading(false);
      })
      .catch((loadError) => {
        if (!mountedRef.current) return;
        setError(getErrorMessage(loadError, 'Could not load comments.'));
        setLoading(false);
      });
    return () => {
      mountedRef.current = false;
    };
  }, [decisionId]);

  const handleCreate = async (event) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setNotice(null);
    try {
      await discussionService.addComment(decisionId, { content: trimmed });
      setContent('');
      setNotice({ type: 'success', message: 'Comment posted.' });
      await loadComments();
    } catch (createError) {
      setNotice({
        type: 'error',
        message: getErrorMessage(createError, 'Could not post your comment.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleHide = async (commentId) => {
    await discussionService.hideComment(commentId);
    await loadComments();
  };

  const handleFlag = async (id) => {
    await discussionService.flagDecision(id);
    onDecisionFlagged?.();
  };

  const handleReported = (commentId) => {
    setReportedIds((previous) => new Set(previous).add(commentId));
  };

  const handleNotify = (message, type = 'success') => {
    setNotice({ message, type });
  };

  const commentCount = countComments(comments);

  return (
    <section className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${
      isDarkMode
        ? 'border-gray-800/80 bg-[#13171e]'
        : 'border-slate-200 bg-white shadow-sm'
    }`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={`flex items-center gap-2 text-base font-bold ${
          isDarkMode ? 'text-white' : 'text-slate-900'
        }`}>
          <span>💬</span> Discussion
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
            isDarkMode ? 'bg-gray-800 text-gray-300' : 'bg-slate-100 text-slate-600'
          }`}>
            {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
          </span>
        </h2>
        {flagged && (
          <span className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
            isDarkMode
              ? 'border-amber-800/50 bg-amber-950/30 text-amber-400'
              : 'border-amber-300 bg-amber-100 text-amber-800'
          }`}>
            🚩 Flagged for review
          </span>
        )}
      </div>

      {notice && (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-xs ${
            notice.type === 'success'
              ? 'bg-emerald-950/40 text-emerald-400'
              : 'bg-red-950/40 text-red-400'
          }`}
        >
          {notice.message}
        </p>
      )}

      <form onSubmit={handleCreate} className="space-y-2">
        <label htmlFor="new-comment" className="sr-only">
          Write a comment
        </label>
        <textarea
          id="new-comment"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Share your thoughts on this decision…"
          rows={3}
          maxLength={5000}
          className={`w-full rounded-lg border px-3 py-2.5 text-sm focus:border-amber-500/70 focus:outline-none focus:ring-1 focus:ring-amber-500/40 ${
            isDarkMode
              ? 'border-gray-800 bg-[#0d0f12] text-gray-200 placeholder-gray-500'
              : 'border-slate-300 bg-white text-slate-800 placeholder-slate-400'
          }`}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] text-gray-500">{content.length}/5000</span>
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="min-h-[38px] rounded-lg bg-amber-400 px-4 text-xs font-bold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'Posting…' : 'Post comment'}
          </button>
        </div>
      </form>

      {moderator && (
        <ModerationPanel
          decisionId={decisionId}
          comments={comments}
          flagged={flagged}
          onHide={handleHide}
          onFlag={handleFlag}
          disabled={loading}
        />
      )}

      {loading && (
        <div className={`rounded-xl border p-6 text-center text-xs ${
          isDarkMode
            ? 'border-gray-800/80 bg-[#0d0f12] text-gray-400'
            : 'border-slate-200 bg-slate-50 text-slate-600'
        }`}>
          Loading comments…
        </div>
      )}

      {!loading && error && (
        <div className="space-y-3 rounded-xl border border-red-900/50 bg-red-950/20 p-5 text-center">
          <p className="text-xs text-red-400">{error}</p>
          <button
            type="button"
            onClick={loadComments}
            className="min-h-[34px] rounded-lg bg-amber-400 px-3 text-[11px] font-bold text-black transition hover:bg-amber-300"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && comments.length === 0 && (
        <p className={`rounded-xl border border-dashed p-6 text-center text-xs ${
          isDarkMode
            ? 'border-gray-800 bg-[#0d0f12] text-gray-400'
            : 'border-slate-300 bg-slate-50 text-slate-600'
        }`}>
          No comments yet. Start the discussion.
        </p>
      )}

      {!loading && !error && comments.length > 0 && (
        <CommentThread
          comments={comments}
          decisionId={decisionId}
          currentUserId={currentUserId}
          moderator={moderator}
          reportedIds={reportedIds}
          onReported={handleReported}
          onChanged={loadComments}
          onNotify={handleNotify}
        />
      )}
    </section>
  );
};

export default DiscussionSection;
