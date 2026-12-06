import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateDecision from './pages/CreateDecision';
import Communities from './pages/Communities';
import Analytics from './pages/Analytics';
import Feedback from './pages/Feedback';
import Poll from './pages/Poll';
import { ThemeProvider } from './context/ThemeContext';

const RequireAuth = ({ children }) => (
  localStorage.getItem('token') ? children : <Navigate to="/login" replace />
);

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          {/* Milestone 2: Decision Creation Page */}
          <Route path="/create-decision" element={<RequireAuth><CreateDecision /></RequireAuth>} />

          {/* Milestone 2: Surya's Community Browsing */}
          <Route path="/communities" element={<RequireAuth><Communities /></RequireAuth>} />

          {/* Milestone 3: Surya's Analytics & Insights Dashboard */}
          <Route path="/analytics" element={<RequireAuth><Analytics /></RequireAuth>} />

          {/* Milestone 3: Feedback workflow */}
          <Route path="/feedback" element={<RequireAuth><Feedback /></RequireAuth>} />

          <Route path="/polls/:id" element={<RequireAuth><Poll /></RequireAuth>} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
