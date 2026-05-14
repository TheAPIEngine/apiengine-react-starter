// items.js — CRUD for the "template-items" Custom Model. Uses devClient exclusively.
// NEVER use sdkClient here — even when an AppUser is the actor, the API call must
// use developer credentials. The AppUser's identity is written into creator_app_user_id
// as a TEXT field value, not conveyed through the JWT.

import { devClient } from './client';

const NS   = import.meta.env.VITE_API_NAMESPACE;
const BASE = `/api/v1/custom/${NS}/models/template-items`;

// listItems — uses the /view/records/ endpoint which supports server-side filtering.
// Always pass filters as params rather than fetching all records and using Array.filter().
// Example params: { status: 'under_review' } or { creator_app_user_id: '42' }
export const listItems = (params = {}) =>
  devClient.get(`${BASE}/view/records/`, { params });

export const getItem = (uuid) =>
  devClient.get(`${BASE}/records/${uuid}/`);

// createItem — the creator_app_user_id field MUST be String(sdkUser.id).
// sdkUser.id is an integer (e.g. 42). The Custom Model field type is TEXT.
// Using a numeric value or declaring the field as UUID type causes a 500 error.
// Correct:   creator_app_user_id: String(sdkUser.id)   → "42"
// Wrong:     creator_app_user_id: sdkUser.id           → 42 (integer, may 500)
// Wrong:     field declared as UUID type               → 500 on any write
export const createItem = (data) =>
  devClient.post(`${BASE}/records/`, data);

export const updateItem = (uuid, data) =>
  devClient.patch(`${BASE}/records/${uuid}/`, data);

export const deleteItem = (uuid) =>
  devClient.delete(`${BASE}/records/${uuid}/`);

// ── Custom Model field reference for "template-items" ─────────────────────────
// When you create this model in the APIEngine dashboard, define these fields:
//
//   title                TEXT        required
//   description          LONG_TEXT   optional
//   status               TEXT        required  (submitted|under_review|approved|rejected)
//   creator_app_user_id  TEXT        required  ← store String(sdkUser.id), NOT UUID type
//   creator_email        TEXT        optional
