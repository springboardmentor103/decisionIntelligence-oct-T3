import { useState } from 'react';

function App() {
  const [darkMode, setDarkMode] = useState(true);

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-brand-dark dark:text-white transition-colors duration-300 flex flex-col items-center justify-center p-6">
        <header className="w-full max-w-xl bg-white dark:bg-brand-charcoal border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-xl p-8 text-center space-y-6">
          <div className="inline-block px-4 py-1.5 rounded-full bg-brand-yellow/10 text-brand-yellow font-semibold text-sm border border-brand-yellow/30">
            DecisionHub • Frontend Core
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight">
            Collaborative Decision-Making & Polling
          </h1>

          <p className="text-sm text-slate-600 dark:text-slate-400">
            Charcoal dark background with bright yellow accents & light mode toggle.
          </p>

          <div className="pt-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="px-6 py-2.5 rounded-lg bg-brand-yellow text-brand-dark font-bold hover:brightness-95 transition-all shadow-md active:scale-95 cursor-pointer"
            >
              Switch to {darkMode ? 'Light' : 'Dark'} Mode
            </button>
          </div>
        </header>
      </div>
    </div>
  );
}

export default App;