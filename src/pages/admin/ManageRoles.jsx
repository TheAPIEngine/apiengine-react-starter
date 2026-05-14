// admin/ManageRoles.jsx — Developer admin view for assigning reviewer roles. Uses devClient.
// Reads and writes to JSON DB (user-roles collection) via roles.js.
// All three states (loading, error, empty) are handled.

import { useState, useEffect, useCallback } from 'react';
import { listAllRoles, setUserRole, deleteUserRole } from '../../api/roles';
import ErrorBanner from '../../components/ErrorBanner';

export default function ManageRoles() {
  const [roles,   setRoles]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [saving,  setSaving]  = useState(null); // userId currently being updated

  // Add reviewer form
  const [newUserId, setNewUserId] = useState('');
  const [newEmail,  setNewEmail]  = useState('');
  const [addErr,    setAddErr]    = useState(null);
  const [adding,    setAdding]    = useState(false);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await listAllRoles();
      setRoles(data.results ?? data);
    } catch (e) {
      setError(e.apiMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRoles(); }, [loadRoles]);

  async function handleAddReviewer(e) {
    e.preventDefault();
    setAddErr(null);
    setAdding(true);
    try {
      await setUserRole(newUserId.trim(), newEmail.trim(), 'reviewer');
      setNewUserId('');
      setNewEmail('');
      await loadRoles();
    } catch (e) {
      setAddErr(e.apiMessage);
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(r) {
    setSaving(r.user_id);
    try {
      const newRole = r.role === 'reviewer' ? 'submitter' : 'reviewer';
      await setUserRole(r.user_id, r.email, newRole);
      await loadRoles();
    } catch (e) {
      alert(e.apiMessage);
    } finally {
      setSaving(null);
    }
  }

  async function handleRemove(r) {
    if (!window.confirm(`Remove role assignment for ${r.email}?`)) return;
    setSaving(r.user_id);
    try {
      await deleteUserRole(r.user_id);
      await loadRoles();
    } catch (e) {
      alert(e.apiMessage);
    } finally {
      setSaving(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Manage Roles</h1>
      <p className="text-sm text-gray-500 mb-6">
        Assign the Reviewer role to AppUsers. Reviewer IDs come from the AppUser auth response
        (plain integers, e.g. 42 — not UUIDs).
      </p>

      {/* Add reviewer form */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Add Reviewer</h2>
        <ErrorBanner message={addErr} onDismiss={() => setAddErr(null)} />
        <form onSubmit={handleAddReviewer} className="flex flex-wrap gap-3 mt-3">
          <input
            type="text" required placeholder="AppUser ID (e.g. 42)"
            value={newUserId} onChange={e => setNewUserId(e.target.value)}
            className="w-40 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <input
            type="email" required placeholder="Email address"
            value={newEmail} onChange={e => setNewEmail(e.target.value)}
            className="flex-1 min-w-[200px] border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button
            type="submit" disabled={adding}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50"
          >
            {adding ? 'Adding…' : 'Add Reviewer'}
          </button>
        </form>
      </div>

      {/* Role list */}
      {loading ? (
        <p className="text-sm text-gray-400">Loading…</p>
      ) : error ? (
        <ErrorBanner message={error} onDismiss={() => { setError(null); loadRoles(); }} />
      ) : roles.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">👥</p>
          <p className="text-sm">No role assignments yet. Add a reviewer above.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {roles.map(r => (
            <div
              key={r.user_id ?? r.id}
              className="bg-white border border-gray-200 rounded-xl px-4 py-3 flex items-center justify-between"
            >
              <div>
                <p className="font-medium text-gray-900 text-sm">{r.email}</p>
                <p className="text-xs text-gray-400">User ID: {r.user_id}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  r.role === 'reviewer'
                    ? 'bg-purple-50 text-purple-700'
                    : 'bg-blue-50 text-blue-700'
                }`}>
                  {r.role}
                </span>
                <button
                  onClick={() => handleToggle(r)}
                  disabled={saving === r.user_id}
                  className="text-xs border border-gray-200 px-2 py-1 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                  Toggle
                </button>
                <button
                  onClick={() => handleRemove(r)}
                  disabled={saving === r.user_id}
                  className="text-xs border border-red-200 text-red-600 px-2 py-1 rounded-lg hover:bg-red-50 disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
