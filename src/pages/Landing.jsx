// Landing.jsx — Public home page. No auth client used.
// Explains the two user personas and provides entry points for each.

import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { devUser, sdkUser, loading } = useAuth();
  const appName = import.meta.env.VITE_APP_NAME || 'My App';

  // Redirect already-authenticated users to their home
  if (!loading && devUser)  return <Navigate to="/admin"     replace />;
  if (!loading && sdkUser)  return <Navigate to="/dashboard" replace />;

  return (
    <div className="max-w-2xl mx-auto text-center py-16">
      <h1 className="text-4xl font-bold text-gray-900 mb-4">{appName}</h1>
      <p className="text-lg text-gray-500 mb-12">
        Submit items for review, track their status, and receive feedback.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
        {/* End-user card */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="text-3xl mb-3">👤</div>
          <h2 className="font-semibold text-gray-900 mb-1">End Users</h2>
          <p className="text-sm text-gray-500 mb-5">
            Create an account, submit items, and track their review status.
          </p>
          <div className="flex gap-2">
            <Link to="/signup" className="flex-1 text-center bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 no-underline font-medium">
              Sign Up
            </Link>
            <Link to="/login" className="flex-1 text-center border border-gray-200 text-gray-700 text-sm px-4 py-2 rounded-lg hover:bg-gray-50 no-underline font-medium">
              Sign In
            </Link>
          </div>
        </div>

        {/* Admin card */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="text-3xl mb-3">🔑</div>
          <h2 className="font-semibold text-gray-900 mb-1">Administrators</h2>
          <p className="text-sm text-gray-500 mb-5">
            Manage all submissions, approve or reject items, and assign reviewer roles.
          </p>
          <Link to="/login?mode=admin" className="block text-center border border-purple-200 text-purple-700 text-sm px-4 py-2 rounded-lg hover:bg-purple-50 no-underline font-medium">
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
