// Category color theme helper
const categoryTheme = {
  Technology: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20', icon: '💻' },
  Career: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', icon: '💼' },
  Education: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20', icon: '🎓' },
  Travel: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/20', icon: '✈️' },
  Finance: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', icon: '📈' },
  Lifestyle: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20', icon: '🌿' },
};

const CommunityCard = ({ community, onSelectCommunity }) => {
  const theme = categoryTheme[community.category] || {
    bg: 'bg-gray-500/10',
    text: 'text-gray-400',
    border: 'border-gray-500/20',
    icon: '👥',
  };

  return (
    <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-5 hover:border-gray-700 transition-all duration-200 hover:shadow-xl hover:shadow-black/40 flex flex-col justify-between group">
      <div>
        {/* Top Header: Category badge & Public status */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border flex items-center space-x-1.5 ${theme.bg} ${theme.text} ${theme.border}`}>
              <span>{theme.icon}</span>
              <span>{community.category}</span>
            </span>
            {community.isPublic !== undefined && (
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">
                {community.isPublic ? 'Public' : 'Private'}
              </span>
            )}
          </div>
          {community.memberCount !== undefined && (
            <span className="text-xs text-gray-400 font-mono flex items-center space-x-1">
              <span>👥</span>
              <span>{community.memberCount.toLocaleString()}</span>
            </span>
          )}
        </div>

        {/* Community Title */}
        <h3 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-1 mb-2">
          {community.name}
        </h3>

        {/* Community Description */}
        <p className="text-xs text-gray-400 line-clamp-3 leading-relaxed mb-4">
          {community.description || 'No description provided.'}
        </p>

        {/* Tags */}
        {community.tags && community.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {community.tags.slice(0, 3).map((tag, idx) => (
              <span
                key={idx}
                className="text-[10px] px-2 py-0.5 rounded-md bg-gray-800/80 text-gray-400 border border-gray-800"
              >
                #{tag}
              </span>
            ))}
            {community.tags.length > 3 && (
              <span className="text-[10px] px-1.5 py-0.5 text-gray-500">
                +{community.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Info & Action */}
      <div className="pt-3 border-t border-gray-800/60 flex items-center justify-between text-xs">
        <span className="text-gray-500 font-mono">
          {community.decisionCount !== undefined ? `${community.decisionCount} decisions` : ''}
        </span>
        <button
          onClick={() => onSelectCommunity && onSelectCommunity(community)}
          className="text-amber-400 hover:text-amber-300 font-semibold flex items-center space-x-1 text-xs transition group-hover:translate-x-0.5"
        >
          <span>View Community</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};

export default CommunityCard;
