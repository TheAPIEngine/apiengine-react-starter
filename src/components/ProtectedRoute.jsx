// ProtectedRoute.jsx — Guards routes by auth state and role.
// requireDev  → must be logged in as developer (devUser)
// requireSdk  → must be logged in as AppUser (sdkUser)
// requireRole → AppUser must have exactly this role ('reviewer')

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  children,
  requireDev  = false,
  requireSdk  = false,
  requireRole = null,
}) {
  const { devUser, sdkUser, isReviewer, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400 text-sm">
        Loading…
      </div>
    );
  }

  if (requireDev && !devUser)   return <Navigate to="/login?mode=admin" replace />;
  if (requireSdk && !sdkUser)   return <Navigate to="/login" replace />;
  if (requireRole === 'reviewer' && !isReviewer) return <Navigate to="/dashboard" replace />;

  return children;
}
