import { useState } from 'react';
import discussionService, { getErrorMessage } from '../services/discussionService';
import { removeDeletedComments } from '../utils/comments';
import useTheme from '../context/useTheme';

const formatTimestamp = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString();
};

const CommentItem = ({
  comment,
  decisionId,
  depth,
  currentUserId,
  moderator,
  reportedIds,
  onReported,
  onChanged,
  onNotify,
}) => {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  const isPlaceholder = Boolean(comment.hidden);
  const isOwner =
    currentUserId != null && Number(currentUserId) === Number(comment.authorId);
  const isReported = Boolean(reportedIds?.has?.(comment.id));
  const canDelete = isOwner || moderator;
  const canReport = !isPlaceholder && !isReported;

  const handleReply = async (event) => {
    event.preventDefault();
    const content = replyContent.trim();
    if (!content || submittingReply) return;

    setSubmittingReply(true);
    try {
      await discussionService.addComment(decisionId, {
        content,
        parentId: comment.id,
      });
      setReplyContent('');
      setReplyOpen(false);
      onNotify('Reply posted.', 'success');
      await onChanged();
    } catch (error) {
      onNotify(getErrorMessage(error, 'Could not post your reply.'), 'error');
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await discussionService.deleteComment(comment.id);
      onNotify('Comment deleted.', 'success');
      await onChanged();
    } catch (error) {
      onNotify(getErrorMessage(error, 'Could not delete this comment.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleReport = async (event) => {
    event.preventDefault();
    const reason = reportReason.trim();
    if (!reason || submittingReport) return;

    setSubmittingReport(true);
    try {
      await discussionService.reportContent({
        targetType: 'COMMENT',
        targetId: comment.id,
        reason,
      });
      onReported(comment.id);
      setReportOpen(false);
      setReportReason('');
      onNotify('Report submitted. Thank you for helping moderate.', 'success');
    } catch (error) {
      if (error?.response?.status === 409) {
        onReported(comment.id);
        setReportOpen(false);
        onNotify('You have already reported this comment.', 'error');
      } else {
        onNotify(getErrorMessage(error, 'Could not submit your report.'), 'error');
      }
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <article className={`rounded-xl border p-3.5 sm:p-4 ${
      isDarkMode
        ? 'border-gray-800/80 bg-[#0d0f12]'
        : 'border-slate-200 bg-slate-50'
    }`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-black">
            {(comment.authorName || 'U').trim().charAt(0).toUpperCase()}
          </div>
          <span className={`truncate text-xs font-semibold ${
            isDarkMode ? 'text-gray-200' : 'text-slate-800'
          }`}>
            {comment.authorName || 'Unknown user'}
          </span>
          {isOwner && (
            <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
              isDarkMode ? 'bg-gray-800 text-gray-300' : 'bg-slate-200 text-slate-600'
            }`}>
              You
            </span>
          )}
        </div>
        <time className={`text-[10px] ${isDarkMode ? 'text-gray-500' : 'text-slate-500'}`}>
          {formatTimestamp(comment.createdAt)}
        </time>
      </div>

      <p
        className={`mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed ${
          isPlaceholder
            ? 'italic text-gray-500'
            : isDarkMode ? 'text-gray-300' : 'text-slate-700'
        }`}
      >
        {comment.content}
      </p>

      {comment.hidden && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
            isDarkMode
              ? 'border-amber-800/50 bg-amber-950/30 text-amber-400'
              : 'border-amber-300 bg-amber-100 text-amber-800'
          }`}>
            Hidden by moderator
          </span>
        </div>
      )}

      <div className={`mt-3 flex flex-wrap items-center gap-2 border-t pt-2.5 text-[11px] ${
        isDarkMode ? 'border-gray-800/60' : 'border-slate-200'
      }`}>
        <button
          type="button"
          onClick={() => setReplyOpen((open) => !open)}
          className={`min-h-[32px] rounded-md px-2 font-semibold transition hover:text-amber-500 ${
            isDarkMode
              ? 'text-gray-400 hover:bg-gray-800/60'
              : 'text-slate-600 hover:bg-slate-200'
          }`}
        >
          {replyOpen ? 'Cancel reply' : '↩ Reply'}
        </button>

        {canReport && (
          <button
            type="button"
            onClick={() => setReportOpen((open) => !open)}
            className={`min-h-[32px] rounded-md px-2 font-semibold transition hover:text-red-500 ${
              isDarkMode
                ? 'text-gray-400 hover:bg-gray-800/60'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            {reportOpen ? 'Cancel report' : '⚑ Report'}
          </button>
        )}

        {isReported && (
          <span className={`text-[10px] ${isDarkMode ? 'text-gray-500' : 'text-slate-500'}`}>Reported by you</span>
        )}

        {canDelete && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className={`min-h-[32px] rounded-md px-2 font-semibold transition hover:text-red-500 disabled:opacity-40 ${
              isDarkMode
                ? 'text-gray-400 hover:bg-gray-800/60'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        )}
      </div>

      {replyOpen && (
        <form onSubmit={handleReply} className="mt-3 space-y-2">
          <textarea
            value={replyContent}
            onChange={(event) => setReplyContent(event.target.value)}
            placeholder={`Reply to ${comment.authorName || 'this comment'}…`}
            maxLength={5000}
            rows={3}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:border-amber-500/70 focus:outline-none focus:ring-1 focus:ring-amber-500/40 ${
              isDarkMode
                ? 'border-gray-800 bg-[#13171e] text-gray-200 placeholder-gray-500'
                : 'border-slate-300 bg-white text-slate-800 placeholder-slate-400'
            }`}
          />
          <button
            type="submit"
            disabled={submittingReply || !replyContent.trim()}
            className="min-h-[36px] rounded-lg bg-amber-400 px-3 text-xs font-bold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submittingReply ? 'Posting…' : 'Post reply'}
          </button>
        </form>
      )}

      {reportOpen && (
        <form onSubmit={handleReport} className="mt-3 space-y-2">
          <label className={`block text-[11px] font-semibold ${
            isDarkMode ? 'text-gray-400' : 'text-slate-600'
          }`}>
            Why are you reporting this comment?
          </label>
          <textarea
            value={reportReason}
            onChange={(event) => setReportReason(event.target.value)}
            placeholder="e.g. Spam, harassment, misinformation…"
            maxLength={255}
            rows={2}
            required
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500/70 focus:outline-none focus:ring-1 focus:ring-red-500/40 ${
              isDarkMode
                ? 'border-gray-800 bg-[#13171e] text-gray-200 placeholder-gray-500'
                : 'border-slate-300 bg-white text-slate-800 placeholder-slate-400'
            }`}
          />
          <button
            type="submit"
            disabled={submittingReport || !reportReason.trim()}
            className="min-h-[36px] rounded-lg border border-red-800/60 bg-red-950/40 px-3 text-xs font-bold text-red-400 transition hover:bg-red-900/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submittingReport ? 'Submitting…' : 'Submit report'}
          </button>
        </form>
      )}

      {comment.replies?.length > 0 && (
        <CommentThread
          comments={comment.replies}
          depth={depth + 1}
          decisionId={decisionId}
          currentUserId={currentUserId}
          moderator={moderator}
          reportedIds={reportedIds}
          onReported={onReported}
          onChanged={onChanged}
          onNotify={onNotify}
        />
      )}
    </article>
  );
};

const CommentThread = ({ comments = [], depth = 0, ...threadProps }) => {
  const visibleComments = removeDeletedComments(comments);

  return (
    <div
      className={
        depth === 0
          ? 'space-y-3'
          : 'mt-3 space-y-3 border-l border-gray-800/70 pl-3 sm:pl-5'
      }
    >
      {visibleComments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          depth={depth}
          {...threadProps}
        />
      ))}
    </div>
  );
};

export default CommentThread;
