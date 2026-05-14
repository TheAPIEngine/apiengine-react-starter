// auth/VerifyEmail.jsx — OTP verification step. Uses sdkClient (no Bearer token needed yet).
// POST /api/v1/sdk/auth/verify-code/ → returns { access, refresh, user }.
// On success, calls loginSdk() and redirects to /dashboard.

import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { sdkVerifyCode } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import ErrorBanner from '../../components/ErrorBanner';

export default function VerifyEmail() {
  const location = useLocation();
  const email    = location.state?.email || '';
  const [code,    setCode]    = useState('');
  const [error,   setError]   = useState(null);
  const [loading, setLoading] = useState(false);

  const { loginSdk, sdkUser } = useAuth();
  const navigate = useNavigate();

  if (sdkUser) return <Navigate to="/dashboard" replace />;

  if (!email) {
    return (
      <div className="max-w-md mx-auto mt-8 text-center">
        <p className="text-gray-600 mb-4">No email address found. Please sign up first.</p>
        <Link to="/signup" className="text-blue-600 hover:underline">Back to Signup</Link>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await sdkVerifyCode(email, code.trim());
      await loginSdk(data.access, data.refresh, data.user);
      navigate('/dashboard', { replace: true });
    } catch (e) {
      setError(e.apiMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Verify Your Email</h1>
      <p className="text-sm text-gray-500 mb-6">
        We sent a 6-digit code to <strong>{email}</strong>.
      </p>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <form onSubmit={handleSubmit} className="space-y-4 mt-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Verification Code
          </label>
          <input
            type="text" required maxLength={6} autoFocus
            value={code} onChange={e => setCode(e.target.value)}
            placeholder="123456"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-center text-2xl font-mono tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit" disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium text-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Verifying…' : 'Verify Email'}
        </button>
      </form>
    </div>
  );
}
