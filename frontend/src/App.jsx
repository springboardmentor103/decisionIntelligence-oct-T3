import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateDecision from './pages/CreateDecision';
import Communities from './pages/Communities';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        
        {/* Milestone 2: Decision Creation Page */}
        <Route path="/create-decision" element={<CreateDecision />} />

        {/* Milestone 2: Surya's Community Browsing */}
        <Route path="/communities" element={<Communities />} />

        {/* Fallback & Redirects */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;