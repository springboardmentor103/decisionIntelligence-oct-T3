import { useEffect, useMemo, useState } from 'react';
import ThemeContext from './theme-context';
import { safeGetItem, safeSetItem } from '../utils/storage';

const getInitialTheme = () => {
  const savedTheme = safeGetItem('theme');
  const initialTheme =
    savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', initialTheme === 'dark');
  root.dataset.theme = initialTheme;
  root.style.colorScheme = initialTheme;
  return initialTheme;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    safeSetItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const syncTheme = (event) => {
      if (event.key === 'theme' && (event.newValue === 'light' || event.newValue === 'dark')) {
        setTheme(event.newValue);
      }
    };
    window.addEventListener('storage', syncTheme);
    return () => window.removeEventListener('storage', syncTheme);
  }, []);

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
