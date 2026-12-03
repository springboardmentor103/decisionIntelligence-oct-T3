import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateDecision from './pages/CreateDecision';
import Communities from './pages/Communities';
import Analytics from './pages/Analytics';
import Poll from './pages/Poll';
import Feedback from './pages/Feedback';
import ErrorBoundary from './components/ErrorBoundary';
import { ThemeProvider } from './context/ThemeContext';
import { hasStoredToken } from './utils/storage';

const RequireAuth = ({ children }) =>
  hasStoredToken() ? children : <Navigate to="/login" replace />;

/**
 * Route-level boundary: a crash in one page shows a recoverable fallback
 * instead of blanking the entire application. Each route gets its own instance,
 * so navigating away naturally resets it.
 */
const RouteBoundary = ({ label, children }) => (
  <ErrorBoundary
    title={`${label} failed to load`}
    description="This page hit an unexpected error. You can retry the page or return to your dashboard."
    resetKeys={[label]}
  >
    {children}
  </ErrorBoundary>
);

const HomeRedirect = () => (
  <Navigate to={hasStoredToken() ? '/dashboard' : '/login'} replace />
);

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<RouteBoundary label="Sign in"><Login /></RouteBoundary>} />
          <Route path="/register" element={<RouteBoundary label="Registration"><Register /></RouteBoundary>} />

          <Route path="/dashboard" element={<RequireAuth><RouteBoundary label="Dashboard"><Dashboard /></RouteBoundary></RequireAuth>} />

          {/* Milestone 2: Decision Creation Page */}
          <Route path="/create-decision" element={<RequireAuth><RouteBoundary label="Decision creation"><CreateDecision /></RouteBoundary></RequireAuth>} />

          {/* Milestone 2: Surya's Community Browsing */}
          <Route path="/communities" element={<RequireAuth><RouteBoundary label="Communities"><Communities /></RouteBoundary></RequireAuth>} />

          {/* Milestone 3: Surya's Analytics & Insights Dashboard */}
          <Route path="/analytics" element={<RequireAuth><RouteBoundary label="Analytics"><Analytics /></RouteBoundary></RequireAuth>} />

          <Route path="/polls/:id" element={<RequireAuth><RouteBoundary label="Poll"><Poll /></RouteBoundary></RequireAuth>} />

          {/* Milestone 3: Feedback workflow (previously present but unreachable) */}
          <Route path="/feedback" element={<RequireAuth><RouteBoundary label="Feedback"><Feedback /></RouteBoundary></RequireAuth>} />

          <Route path="/" element={<HomeRedirect />} />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
