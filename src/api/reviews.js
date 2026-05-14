// reviews.js — CRUD for the "template-reviews" Custom Model. Uses devClient exclusively.
// Links to items via item_uuid TEXT field (stores the item record's UUID string).
// reviewer_app_user_id is TEXT storing String(sdkUser.id) — same rule as items.js.

import { devClient } from './client';

const NS   = import.meta.env.VITE_API_NAMESPACE;
const BASE = `/api/v1/custom/${NS}/models/template-reviews`;

// listReviews — pass { item_uuid: '<uuid>' } to get reviews for a specific item.
export const listReviews = (params = {}) =>
  devClient.get(`${BASE}/view/records/`, { params });

export const getReview = (uuid) =>
  devClient.get(`${BASE}/records/${uuid}/`);

// createReview — item_uuid links this review to an item record.
// reviewer_app_user_id must be String(sdkUser.id), same as creator_app_user_id in items.
export const createReview = (data) =>
  devClient.post(`${BASE}/records/`, data);

export const updateReview = (uuid, data) =>
  devClient.patch(`${BASE}/records/${uuid}/`, data);

export const deleteReview = (uuid) =>
  devClient.delete(`${BASE}/records/${uuid}/`);

// ── Custom Model field reference for "template-reviews" ───────────────────────
// When you create this model in the APIEngine dashboard, define these fields:
//
//   item_uuid             TEXT     required  ← UUID string of the linked item record
//   rating                NUMBER   required  (1–10)
//   feedback              LONG_TEXT optional
//   reviewer_app_user_id  TEXT     required  ← String(sdkUser.id), NOT UUID type
//   reviewer_name         TEXT     optional
