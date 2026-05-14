// admin/Dashboard.jsx — Developer admin view (devUser required). Uses devClient only.
// Lists all items across all users. Status changes via updateItem (devClient PATCH).
// Loads reviews per item on expand via listReviews with server-side item_uuid filter.

import { useState, useEffect, useCallback } from 'react';
import { listItems, updateItem } from '../../api/items';
import { listReviews } from '../../api/reviews';
import ErrorBanner from '../../components/ErrorBanner';

const f = (record, key) => record?.fields?.[key] ?? record?.[key];

const STATUSES = ['submitted', 'under_review', 'approved', 'rejected'];

const STATUS_BADGE = {
  submitted:    'bg-blue-50   text-blue-700',
  under_review: 'bg-yellow-50 text-yellow-700',
  approved:     'bg-green-50  text-green-700',
  rejected:     'bg-red-50    text-red-700',
};

export default function AdminDashboard() {
  const [items,    setItems]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [reviews,  setReviews]  = useState({});  // keyed by item uuid
  const [expanded, setExpanded] = useState(null); // item uuid whose reviews are shown
  const [updating, setUpdating] = useState(null); // item uuid being status-updated

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // No creator filter — admin sees all items
      const { data } = await listItems();
      setItems(data.results ?? data);
    } catch (e) {
      setError(e.apiMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadItems(); }, [loadItems]);

  async function toggleExpand(uuid) {
    if (expanded === uuid) { setExpanded(null); return; }
    setExpanded(uuid);
    // Only fetch reviews once per item; cache in state
    if (!reviews[uuid]) {
      try {
        const { data } = await listReviews({ item_uuid: uuid });
        setReviews(prev => ({ ...prev, [uuid]: data.results ?? data }));
      } catch {
        setReviews(prev => ({ ...prev, [uuid]: [] }));
      }
    }
  }

  async function handleStatusChange(uuid, newStatus) {
    setUpdating(uuid);
    try {
      await updateItem(uuid, { status: newStatus });
      // Optimistic update — avoid a full refetch for a single field change
      setItems(prev =>
        prev.map(item => {
          if (item.uuid !== uuid) return item;
          // Handle both flat and nested-fields response shapes
          if (item.fields) return { ...item, fields: { ...item.fields, status: newStatus } };
          return { ...item, status: newStatus };
        }),
      );
    } catch (e) {
      alert(e.apiMessage);
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">All Items</h1>
          <p className="text-sm text-gray-500">{items.length} total</p>
        </div>
        <button
          onClick={loadItems}
          className="text-sm border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50"
        >
          ↻ Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading…</p>
      ) : error ? (
        <ErrorBanner message={error} onDismiss={() => { setError(null); loadItems(); }} />
      ) : items.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-sm">No items yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => {
            const status  = f(item, 'status') || 'submitted';
            const title   = f(item, 'title');
            const desc    = f(item, 'description');
            const creator = f(item, 'creator_email') || '—';
            const itemReviews = reviews[item.uuid];

            return (
              <div key={item.uuid} className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">by {creator}</p>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{desc}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Status selector — writes back to the Custom Model via devClient */}
                    <select
                      value={status}
                      disabled={updating === item.uuid}
                      onChange={e => handleStatusChange(item.uuid, e.target.value)}
                      className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {STATUSES.map(s => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => toggleExpand(item.uuid)}
                      className="text-xs border border-blue-200 text-blue-600 px-2 py-1.5 rounded-lg hover:bg-blue-50"
                    >
                      {expanded === item.uuid ? 'Hide' : 'Reviews'}
                    </button>
                  </div>
                </div>

                {/* Reviews panel */}
                {expanded === item.uuid && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                      Reviews
                    </p>
                    {!itemReviews ? (
                      <p className="text-sm text-gray-400">Loading…</p>
                    ) : itemReviews.length === 0 ? (
                      <p className="text-sm text-gray-400">No reviews yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {itemReviews.map(r => (
                          <div key={r.uuid} className="bg-gray-50 rounded-lg px-3 py-2 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-gray-700">
                                {f(r, 'reviewer_name') || '—'}
                              </span>
                              <span className="text-yellow-600 font-semibold">
                                {f(r, 'rating')}/10
                              </span>
                            </div>
                            {f(r, 'feedback') && (
                              <p className="text-gray-500 mt-1">{f(r, 'feedback')}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
