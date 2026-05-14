// user/Dashboard.jsx — AppUser view (sdkUser required). Uses devClient via listItems/createItem.
// Lists only this user's items via server-side filter: creator_app_user_id = String(sdkUser.id).
// Never fetches all records and filters client-side — that does not scale.

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { listItems, createItem } from '../../api/items';
import ErrorBanner from '../../components/ErrorBanner';

// Custom Model records return fields at the top level of the JSON object.
// Use the f() helper to stay resilient if the API wraps fields under a "fields" key.
const f = (record, key) => record?.fields?.[key] ?? record?.[key];

const STATUS_BADGE = {
  submitted:    'bg-blue-50   text-blue-700   border-blue-200',
  under_review: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  approved:     'bg-green-50  text-green-700  border-green-200',
  rejected:     'bg-red-50    text-red-700    border-red-200',
};

export default function UserDashboard() {
  const { sdkUser } = useAuth();

  const [items,   setItems]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const [title,   setTitle]   = useState('');
  const [desc,    setDesc]    = useState('');
  const [saving,  setSaving]  = useState(false);
  const [formErr, setFormErr] = useState(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Server-side filter — never fetch all and use Array.filter()
      const { data } = await listItems({ creator_app_user_id: String(sdkUser.id) });
      setItems(data.results ?? data);
    } catch (e) {
      setError(e.apiMessage);
    } finally {
      setLoading(false);
    }
  }, [sdkUser.id]);

  useEffect(() => { loadItems(); }, [loadItems]);

  async function handleCreate(e) {
    e.preventDefault();
    setFormErr(null);
    setSaving(true);
    try {
      await createItem({
        title,
        description: desc,
        status:      'submitted',
        // CRITICAL: AppUser IDs are plain integers (e.g. 42).
        // The Custom Model field type must be TEXT, not UUID.
        // Always call String() — passing the integer directly may cause a 500.
        creator_app_user_id: String(sdkUser.id),
        creator_email:       sdkUser.email,
      });
      setTitle('');
      setDesc('');
      await loadItems();
    } catch (e) {
      setFormErr(e.apiMessage);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">My Items</h1>
      <p className="text-sm text-gray-500 mb-6">Logged in as {sdkUser.email}</p>

      {/* Create form */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Submit New Item</h2>
        <ErrorBanner message={formErr} onDismiss={() => setFormErr(null)} />
        <form onSubmit={handleCreate} className="space-y-3 mt-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text" required value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              rows={3} value={desc}
              onChange={e => setDesc(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit" disabled={saving}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Submitting…' : 'Submit Item'}
          </button>
        </form>
      </div>

      {/* Item list */}
      {loading ? (
        <p className="text-sm text-gray-400">Loading…</p>
      ) : error ? (
        <ErrorBanner message={error} onDismiss={() => { setError(null); loadItems(); }} />
      ) : items.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-sm">No items yet. Submit your first item above.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => {
            const status = f(item, 'status') || 'submitted';
            return (
              <div key={item.uuid} className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{f(item, 'title')}</p>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{f(item, 'description')}</p>
                  </div>
                  <span className={`shrink-0 text-xs font-medium px-2 py-1 rounded-full border ${STATUS_BADGE[status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                    {status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
