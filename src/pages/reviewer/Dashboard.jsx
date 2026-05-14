// reviewer/Dashboard.jsx — Reviewer view (sdkUser + reviewer role required).
// Uses devClient via listItems + createReview. AppUser JWT is NOT used for these calls.
// Fetches items with status 'under_review' using a server-side filter.

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { listItems } from '../../api/items';
import { createReview } from '../../api/reviews';
import ErrorBanner from '../../components/ErrorBanner';

const f = (record, key) => record?.fields?.[key] ?? record?.[key];

export default function ReviewerDashboard() {
  const { sdkUser } = useAuth();

  const [items,    setItems]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [selected, setSelected] = useState(null); // uuid of item being reviewed
  const [rating,   setRating]   = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving,   setSaving]   = useState(false);
  const [formErr,  setFormErr]  = useState(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Server-side filter — only items waiting for review
      const { data } = await listItems({ status: 'under_review' });
      setItems(data.results ?? data);
    } catch (e) {
      setError(e.apiMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadItems(); }, [loadItems]);

  async function submitReview(itemUuid) {
    if (!rating) return;
    setFormErr(null);
    setSaving(true);
    try {
      await createReview({
        item_uuid:            itemUuid,               // TEXT: the item's UUID string
        rating:               Number(rating),
        feedback,
        // AppUser ID must be String() — same rule as in items.js
        reviewer_app_user_id: String(sdkUser.id),
        reviewer_name: [sdkUser.first_name, sdkUser.last_name].filter(Boolean).join(' ') || sdkUser.email,
      });
      setSelected(null);
      setRating('');
      setFeedback('');
      await loadItems();
    } catch (e) {
      setFormErr(e.apiMessage);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Review Queue</h1>
      <p className="text-sm text-gray-500 mb-6">Items awaiting your review</p>

      {loading ? (
        <p className="text-sm text-gray-400">Loading…</p>
      ) : error ? (
        <ErrorBanner message={error} onDismiss={() => { setError(null); loadItems(); }} />
      ) : items.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">✅</p>
          <p className="text-sm">No items awaiting review.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => (
            <div key={item.uuid} className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{f(item, 'title')}</p>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{f(item, 'description')}</p>
                </div>
                <button
                  onClick={() => setSelected(selected === item.uuid ? null : item.uuid)}
                  className="shrink-0 text-sm bg-yellow-50 text-yellow-700 border border-yellow-200 px-3 py-1.5 rounded-lg hover:bg-yellow-100"
                >
                  {selected === item.uuid ? 'Cancel' : 'Review'}
                </button>
              </div>

              {selected === item.uuid && (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                  <ErrorBanner message={formErr} onDismiss={() => setFormErr(null)} />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Rating (1–10)</label>
                    <input
                      type="number" min={1} max={10} required
                      value={rating} onChange={e => setRating(e.target.value)}
                      className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Feedback</label>
                    <textarea
                      rows={3} value={feedback}
                      onChange={e => setFeedback(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    />
                  </div>
                  <button
                    onClick={() => submitReview(item.uuid)}
                    disabled={saving || !rating}
                    className="bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-yellow-700 disabled:opacity-50"
                  >
                    {saving ? 'Submitting…' : 'Submit Review'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
