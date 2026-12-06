import { useState } from 'react';
import { isModerator } from '../utils/auth';
import { getErrorMessage } from '../services/discussionService';
import useTheme from '../context/useTheme';

const flattenComments = (nodes) =>
  (Array.isArray(nodes) ? nodes : []).flatMap((node) => [
    node,
    ...flattenComments(node.replies),
  ]);

const ModerationPanel = ({
  decisionId,
  comments = [],
  flagged = false,
  onHide,
  onFlag,
  disabled = false,
}) => {
  const [busyCommentId, setBusyCommentId] = useState(null);
  const [flagging, setFlagging] = useState(false);
  const [notice, setNotice] = useState(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  // Server-side authorization is authoritative; this only hides the controls.
  if (!isModerator()) return null;

  const targets = flattenComments(comments);

  const handleHide = async (commentId) => {
    if (busyCommentId != null) return;
    setBusyCommentId(commentId);
    setNotice(null);
    try {
      await onHide(commentId);
      setNotice({ type: 'success', message: 'Comment hidden from the thread.' });
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not hide this comment.'),
      });
    } finally {
      setBusyCommentId(null);
    }
  };

  const handleFlag = async () => {
    if (flagging || flagged) return;
    setFlagging(true);
    setNotice(null);
    try {
      await onFlag(decisionId);
      setNotice({ type: 'success', message: 'Decision flagged for review.' });
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not flag this decision.'),
      });
    } finally {
      setFlagging(false);
    }
  };

  return (
    <section
      aria-label="Moderation panel"
      className={`rounded-2xl border p-4 sm:p-5 ${
        isDarkMode
          ? 'border-amber-900/50 bg-[#13171e]'
          : 'border-amber-300 bg-amber-50'
      }`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className={`text-sm font-bold ${
            isDarkMode ? 'text-amber-400' : 'text-amber-800'
          }`}>🛡 Moderation panel</h2>
          <p className={`mt-0.5 text-[11px] ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>
            Visible to administrators and moderators only.
          </p>
        </div>
        <button
          type="button"
          onClick={handleFlag}
          disabled={flagged || flagging || disabled}
          className={`min-h-[36px] rounded-lg border px-3 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            isDarkMode
              ? 'border-amber-800/60 bg-amber-950/30 text-amber-400 hover:bg-amber-900/40'
              : 'border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-200'
          }`}
        >
          {flagged
            ? '🚩 Flagged for review'
            : flagging
              ? 'Flagging…'
              : '🚩 Flag decision'}
        </button>
      </div>

      {notice && (
        <p
          role="status"
          className={`mb-3 rounded-lg px-3 py-2 text-[11px] ${
            notice.type === 'success'
              ? 'bg-emerald-950/40 text-emerald-400'
              : 'bg-red-950/40 text-red-400'
          }`}
        >
          {notice.message}
        </p>
      )}

      <div className={`mb-2 text-[10px] font-bold uppercase tracking-wider ${
        isDarkMode ? 'text-gray-400' : 'text-slate-600'
      }`}>
        Comments ({targets.length})
      </div>
      {targets.length === 0 ? (
        <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>
          No comments to moderate yet.
        </p>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {targets.map((comment) => {
            const alreadyHidden = comment.hidden || comment.deleted;
            const busy = busyCommentId === comment.id;
            return (
              <li
                key={comment.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                  isDarkMode
                    ? 'border-gray-800/80 bg-[#0d0f12]'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <span className={`text-[11px] font-semibold ${
                    isDarkMode ? 'text-gray-300' : 'text-slate-800'
                  }`}>
                    {comment.authorName || 'Unknown user'}
                  </span>
                  <p className={`truncate text-[11px] ${
                    isDarkMode ? 'text-gray-400' : 'text-slate-600'
                  }`}>
                    {comment.content}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleHide(comment.id)}
                  disabled={alreadyHidden || busy || disabled}
                  className="min-h-[32px] shrink-0 rounded-md border border-gray-700 px-2 text-[10px] font-bold text-gray-400 transition hover:border-amber-700 hover:text-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {alreadyHidden
                    ? 'Hidden'
                    : busy
                      ? 'Hiding…'
                      : 'Hide comment'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ModerationPanel;
