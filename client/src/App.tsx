import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './store/auth';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Prep from './pages/Prep';
import Lab from './pages/Lab';
import Complete from './pages/Complete';
import Report from './pages/Report';
import Teacher from './pages/Teacher';

function Protected({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-white/50">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
      <Route path="/experiments/:slug" element={<Protected><Prep /></Protected>} />
      <Route path="/lab/:attemptId" element={<Protected><Lab /></Protected>} />
      <Route path="/complete/:attemptId" element={<Protected><Complete /></Protected>} />
      <Route path="/report/:attemptId" element={<Protected><Report /></Protected>} />
      <Route path="/teacher" element={<Protected><Teacher /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
