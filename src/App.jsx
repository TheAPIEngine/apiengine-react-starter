// App.jsx — Route definitions. Protected routes are guarded by ProtectedRoute.
// Do not add auth logic here — all auth state lives in AuthContext.

import { Routes, Route, Navigate } from 'react-router-dom';
import Layout            from './components/Layout';
import ProtectedRoute    from './components/ProtectedRoute';
import Landing           from './pages/Landing';
import Login             from './pages/auth/Login';
import Signup            from './pages/auth/Signup';
import VerifyEmail       from './pages/auth/VerifyEmail';
import UserDashboard     from './pages/user/Dashboard';
import ReviewerDashboard from './pages/reviewer/Dashboard';
import AdminDashboard    from './pages/admin/Dashboard';
import ManageRoles       from './pages/admin/ManageRoles';

export default function App() {
  return (
    <Layout>
      <Routes>
        {/* Public */}
        <Route path="/"       element={<Landing />} />
        <Route path="/login"  element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify" element={<VerifyEmail />} />

        {/* AppUser — any authenticated SDK user */}
        <Route path="/dashboard" element={
          <ProtectedRoute requireSdk>
            <UserDashboard />
          </ProtectedRoute>
        } />

        {/* AppUser — reviewer role required */}
        <Route path="/reviewer" element={
          <ProtectedRoute requireSdk requireRole="reviewer">
            <ReviewerDashboard />
          </ProtectedRoute>
        } />

        {/* Developer — admin only */}
        <Route path="/admin" element={
          <ProtectedRoute requireDev>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/admin/roles" element={
          <ProtectedRoute requireDev>
            <ManageRoles />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
