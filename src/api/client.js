// client.js — Two Axios instances: devClient (Custom Models + management) and sdkClient (/sdk/ only).
// RULE: devClient for ALL Custom Model endpoints. sdkClient for /api/v1/sdk/ endpoints ONLY.
// This file never needs to change when you adapt the template to a new domain.

import axios from 'axios';

const BASE_URL = 'https://api.theapiengine.com';

// ── Error classifier ──────────────────────────────────────────────────────────
// Attach err.apiMessage to every rejected error so pages can do:
//   catch (e) { setError(e.apiMessage) }
// Never use generic "Something went wrong" strings.

export function classifyApiError(err) {
  if (!err.response) return 'Network error — check your connection.';

  const { status, data } = err.response;
  const detail = typeof data?.detail === 'string' ? data.detail : '';

  if (status === 400) {
    const msgs = [];
    if (data && typeof data === 'object') {
      for (const [field, errors] of Object.entries(data)) {
        if (field === 'detail') continue;
        const text = Array.isArray(errors) ? errors.join(', ') : String(errors);
        msgs.push(`${field}: ${text}`);
      }
    }
    return msgs.length ? msgs.join(' | ') : detail || 'Invalid request — check your input.';
  }
  if (status === 401) {
    // This specific message means you used sdkClient (AppUser JWT) on a Custom Model endpoint.
    // Fix: switch to devClient. Do NOT retry with a refresh — the token type is wrong, not expired.
    if (detail.includes('not valid for any type'))
      return 'Wrong credential type — developer credentials required here.';
    return 'Session expired — please log in again.';
  }
  if (status === 403) return detail || 'Access denied.';
  if (status === 404) return 'Not found — the resource may have been deleted.';
  if (status === 409) return 'Conflict — this record already exists.';
  if (status === 500) return 'Server error — possible field type mismatch on write.';
  return detail || `Unexpected error (${status}).`;
}

// ── Axios instance factory ────────────────────────────────────────────────────

function makeClient({ apiKey, accessKey, refreshKey, refreshUrl }) {
  const client = axios.create({
    baseURL: BASE_URL,
    headers: { 'X-API-Key': apiKey },
  });

  // Attach Bearer token from localStorage on every request
  client.interceptors.request.use(config => {
    const token = localStorage.getItem(accessKey);
    if (token) config.headers['Authorization'] = `Bearer ${token}`;
    return config;
  });

  // Handle 401: attempt one token refresh, then force logout
  let refreshPromise = null;

  client.interceptors.response.use(
    res => res,
    async err => {
      const original = err.config;

      if (err.response?.status === 401 && !original._retry) {
        original._retry = true;
        const refresh = localStorage.getItem(refreshKey);

        if (refresh) {
          try {
            // Share a single in-flight refresh across concurrent 401s
            if (!refreshPromise) {
              refreshPromise = axios.post(
                `${BASE_URL}${refreshUrl}`,
                { refresh },
                { headers: { 'X-API-Key': apiKey } },
              );
            }
            const { data } = await refreshPromise;
            refreshPromise = null;
            localStorage.setItem(accessKey, data.access);
            original.headers['Authorization'] = `Bearer ${data.access}`;
            return client(original);
          } catch {
            refreshPromise = null;
          }
        }

        // Refresh failed or no refresh token — force logout
        localStorage.removeItem(accessKey);
        localStorage.removeItem(refreshKey);
        window.dispatchEvent(new CustomEvent('auth:logout'));
      }

      err.apiMessage = classifyApiError(err);
      return Promise.reject(err);
    },
  );

  return client;
}

// ── Developer client ──────────────────────────────────────────────────────────
// Use for: Custom Models, JSON DB, all management endpoints.
// Tokens stored in localStorage as: dev_access, dev_refresh

export const devClient = makeClient({
  apiKey:     import.meta.env.VITE_API_KEY,
  accessKey:  'dev_access',
  refreshKey: 'dev_refresh',
  refreshUrl: '/accounts/v1/api/auth/token/refresh/',
});

// ── SDK (AppUser) client ──────────────────────────────────────────────────────
// Use for: /api/v1/sdk/ endpoints ONLY (signup, login, verify, me).
// Tokens stored in localStorage as: sdk_access, sdk_refresh
// NEVER pass sdkClient to any Custom Model or JSON DB endpoint.

export const sdkClient = makeClient({
  apiKey:     import.meta.env.VITE_SDK_API_KEY,
  accessKey:  'sdk_access',
  refreshKey: 'sdk_refresh',
  refreshUrl: '/api/v1/sdk/auth/token/refresh/',
});
