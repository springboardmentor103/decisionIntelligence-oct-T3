import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary
      title="DecisionHub could not start"
      description="An unexpected application error occurred before the page could render. Try again, or reload the app."
    >
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
