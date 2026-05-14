// auth.js — Developer and AppUser auth endpoints.
// devClient: developer login + profile (grants access to management endpoints).
// sdkClient: AppUser signup / verify / login / profile (grants access to /sdk/ only).

import { devClient, sdkClient } from './client';

// ── Developer auth ────────────────────────────────────────────────────────────
// Response: { access, refresh } — no user object; call devMe() to get profile.

export const devLogin = (email, password) =>
  devClient.post('/accounts/v1/api/auth/token/', { email, password });

export const devMe = () =>
  devClient.get('/accounts/v1/api/auth/me/');

// ── AppUser (SDK) auth ────────────────────────────────────────────────────────
// sdkSignup triggers a verification email with a 6-digit OTP code.
// sdkVerifyCode redeems the OTP and returns { access, refresh, user }.
// user.id is a plain integer (e.g. 42) — NOT a UUID. Use String(user.id) when
// writing to any Custom Model field that stores the AppUser's identity.

export const sdkSignup = (email, password, firstName = '', lastName = '') =>
  sdkClient.post('/api/v1/sdk/auth/signup/', {
    email,
    password,
    first_name: firstName,
    last_name:  lastName,
  });

export const sdkVerifyCode = (email, code) =>
  sdkClient.post('/api/v1/sdk/auth/verify-code/', { email, code });

export const sdkLogin = (email, password) =>
  sdkClient.post('/api/v1/sdk/auth/login/', { email, password });

export const sdkMe = () =>
  sdkClient.get('/api/v1/sdk/auth/me/');
