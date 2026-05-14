// roles.js — Role management via JSON DB at /api/v1/db/{NAMESPACE}/user-roles/.
// Uses devClient. JSON DB is appropriate here: roles is small config-level data,
// so client-side filtering across the full record set is acceptable.
// For anything with many records (e.g. user submissions), use a Custom Model instead.

import { devClient } from './client';

const NS   = import.meta.env.VITE_API_NAMESPACE;
const BASE = `/api/v1/db/${NS}/user-roles`;

// listAllRoles — returns all role assignment records.
export const listAllRoles = () =>
  devClient.get(`${BASE}/`);

// getUserRole — returns the role for a given AppUser ID, defaulting to 'submitter'.
// userId should be String(sdkUser.id) or the integer sdkUser.id (both work here).
export const getUserRole = async (userId) => {
  const { data } = await devClient.get(`${BASE}/`);
  const records = data.results ?? data;
  const match = records.find(r => r.user_id === String(userId));
  return match ? match.role : 'submitter';
};

// setUserRole — creates a new role record or updates an existing one.
// userId must be stored as a string: String(sdkUser.id).
export const setUserRole = async (userId, email, role) => {
  const { data } = await devClient.get(`${BASE}/`);
  const records = data.results ?? data;
  const existing = records.find(r => r.user_id === String(userId));
  if (existing) {
    return devClient.patch(`${BASE}/${existing.id}/`, { role });
  }
  return devClient.post(`${BASE}/`, { user_id: String(userId), email, role });
};

// deleteUserRole — removes the role record; the user reverts to 'submitter' default.
export const deleteUserRole = async (userId) => {
  const { data } = await devClient.get(`${BASE}/`);
  const records = data.results ?? data;
  const existing = records.find(r => r.user_id === String(userId));
  if (existing) {
    return devClient.delete(`${BASE}/${existing.id}/`);
  }
};
