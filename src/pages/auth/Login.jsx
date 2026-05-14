// auth/Login.jsx — Toggle between AppUser login (sdkClient) and Developer login (devClient).
// AppUser:    POST /api/v1/sdk/auth/login/           → sdk_access + sdk_refresh + user
// Developer:  POST /accounts/v1/api/auth/token/     → dev_access + dev_refresh (then fetches /me/)
// After SDK login:  redirect to /reviewer if role=reviewer, else /dashboard.
// After dev login:  redirect to /admin.

import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { sdkLogin, devLogin, devMe } from '../../api/auth';
import { getUserRole } from '../../api/roles';
import ErrorBanner from '../../components/ErrorBanner';

export default function Login() {
  const [searchParams] = useSearchParams();
  const [mode,     setMode]     = useState(searchParams.get('mode') === 'admin' ? 'dev' : 'sdk');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState(null);
  const [loading,  setLoading]  = useState(false);

  const { loginDev, loginSdk, devUser, sdkUser } = useAuth();
  const navigate = useNavigate();

  if (devUser)  return <Navigate to="/admin"     replace />;
  if (sdkUser)  return <Navigate to="/dashboard" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'sdk') {
        const { data } = await sdkLogin(email, password);
        await loginSdk(data.access, data.refresh, data.user);
        // Check role directly from API instead of relying on state (not yet updated)
        const role = await getUserRole(data.user.id).catch(() => 'submitter');
        navigate(role === 'reviewer' ? '/reviewer' : '/dashboard', { replace: true });
      } else {
        const { data: tokenData } = await devLogin(email, password);
        // Store access token before calling devMe so the interceptor can attach it
        localStorage.setItem('dev_access',  tokenData.access);
        localStorage.setItem('dev_refresh', tokenData.refresh);
        const { data: userData } = await devMe().catch(() => ({ data: { email } }));
        loginDev(tokenData.access, tokenData.refresh, userData);
        navigate('/admin', { replace: true });
      }
    } catch (e) {
      setError(e.apiMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Sign In</h1>

      {/* Mode toggle */}
      <div className="flex rounded-lg border border-gray-200 overflow-hidden mb-6">
        <button
          type="button"
          onClick={() => { setMode('sdk'); setError(null); }}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            mode === 'sdk' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          End User
        </button>
        <button
          type="button"
          onClick={() => { setMode('dev'); setError(null); }}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            mode === 'dev' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          Administrator
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <form onSubmit={handleSubmit} className="space-y-4 mt-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email" required autoComplete="email"
            value={email} onChange={e => setEmail(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input
            type="password" required autoComplete="current-password"
            value={password} onChange={e => setPassword(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit" disabled={loading}
          className={`w-full py-2 rounded-lg text-white font-medium text-sm transition-colors disabled:opacity-50 ${
            mode === 'sdk' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-purple-600 hover:bg-purple-700'
          }`}
        >
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      {mode === 'sdk' && (
        <p className="text-sm text-gray-500 mt-4 text-center">
          No account?{' '}
          <Link to="/signup" className="text-blue-600 hover:underline">Sign up</Link>
        </p>
      )}
    </div>
  );
}
