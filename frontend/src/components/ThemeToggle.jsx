import useTheme from '../context/useTheme';

const ThemeToggle = ({ className = '', compact = false }) => {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300/70 bg-white/80 px-3 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-100 dark:border-white/10 dark:bg-[#13171e] dark:text-gray-200 dark:hover:bg-gray-800 ${className}`}
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
      <span className={compact ? 'hidden sm:inline' : ''}>
        {theme === 'dark' ? 'Light mode' : 'Dark mode'}
      </span>
    </button>
  );
};

export default ThemeToggle;
