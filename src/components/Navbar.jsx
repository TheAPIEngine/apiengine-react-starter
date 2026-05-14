// Navbar.jsx — Renders navigation links appropriate to the active auth state.
// Developer session: admin links + purple badge.
// AppUser session: user links + role badge.
// No session: sign-in / sign-up links.

import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { devUser, sdkUser, isReviewer, logoutDev, logoutSdk } = useAuth();
  const navigate = useNavigate();
  const appName  = import.meta.env.VITE_APP_NAME || 'My App';

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
      <Link to="/" className="font-bold text-gray-900 text-lg no-underline">
        {appName}
      </Link>

      <div className="flex items-center gap-4 text-sm">
        {/* Developer session */}
        {devUser && (
          <>
            <Link to="/admin"        className="text-gray-600 hover:text-gray-900">All Items</Link>
            <Link to="/admin/roles"  className="text-gray-600 hover:text-gray-900">Manage Roles</Link>
            <span className="text-xs font-medium bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
              Admin
            </span>
            <button
              onClick={() => { logoutDev(); navigate('/'); }}
              className="text-red-500 hover:text-red-700 bg-transparent border-none cursor-pointer"
            >
              Logout
            </button>
          </>
        )}

        {/* AppUser session (shown only when no dev session) */}
        {sdkUser && !devUser && (
          <>
            <Link to="/dashboard" className="text-gray-600 hover:text-gray-900">My Items</Link>
            {isReviewer && (
              <Link to="/reviewer" className="text-gray-600 hover:text-gray-900">Review Queue</Link>
            )}
            <span className="text-xs font-medium bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
              {isReviewer ? 'Reviewer' : 'User'}
            </span>
            <span className="text-gray-400 text-xs hidden sm:inline">{sdkUser.email}</span>
            <button
              onClick={() => { logoutSdk(); navigate('/'); }}
              className="text-red-500 hover:text-red-700 bg-transparent border-none cursor-pointer"
            >
              Logout
            </button>
          </>
        )}

        {/* No session */}
        {!devUser && !sdkUser && (
          <>
            <Link to="/login"  className="text-gray-600 hover:text-gray-900">Sign In</Link>
            <Link to="/signup" className="bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 no-underline text-sm">
              Sign Up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
