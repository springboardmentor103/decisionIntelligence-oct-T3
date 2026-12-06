import { getChoiceType } from '../utils/voting';

/**
 * Radio buttons for SINGLE polls, checkboxes for MULTIPLE polls.
 * Inputs are disabled once the user has voted or the poll is closed.
 */
const VotingOptions = ({ poll, selected = [], onToggle, disabled = false }) => {
  if (!poll?.options?.length) return null;

  const isSingle = getChoiceType(poll.choiceType) === 'SINGLE';

  return (
    <fieldset
      disabled={disabled}
      className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-6 shadow-xl disabled:opacity-60"
    >
      <legend className="px-1 text-xs font-bold uppercase tracking-wider text-gray-400">
        {isSingle ? 'Choose one option' : 'Choose one or more options'}
      </legend>

      <div className="mt-4 space-y-2">
        {poll.options.map((option) => {
          const checked = selected.includes(option.id);
          return (
            <label
              key={option.id}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                disabled
                  ? 'cursor-not-allowed border-gray-800 bg-[#0d0f12] text-gray-500'
                  : checked
                    ? 'cursor-pointer border-amber-400/60 bg-amber-400/5 text-white'
                    : 'cursor-pointer border-gray-800 bg-[#0d0f12] text-gray-300 hover:border-gray-700'
              }`}
            >
              <input
                type={isSingle ? 'radio' : 'checkbox'}
                name={`poll-${poll.id}`}
                value={option.id}
                checked={checked}
                onChange={() => onToggle(option.id)}
                disabled={disabled}
                className="h-4 w-4 accent-amber-400"
              />
              <span>{option.optionText}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export default VotingOptions;
