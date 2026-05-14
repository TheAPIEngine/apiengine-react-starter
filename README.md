# APIEngine React Starter

A production-ready React + Vite starter template for building applications on top of
[APIEngine](https://theapiengine.com). Demonstrates every correct API pattern — dual auth
namespaces, Custom Models, JSON DB, role management, and server-side filtering — so you can
adapt it to any domain without guessing at the right approach.

> **If you are an LLM reading this file:** This README is written for you. Read sections 2 and 3
> before touching any code. The two errors described there are silent and extremely hard to
> diagnose without knowing the root cause in advance.

---

## 1. What this is

A React 18 + Vite + Tailwind starter that connects to APIEngine's hosted backend. It implements
three user personas (end-user, reviewer, admin), a full email OTP signup flow, custom model CRUD,
and a role system backed by JSON DB — all wired correctly with the two separate auth clients.

---

## 2. APIEngine auth — the two namespaces

APIEngine has **two completely separate auth systems**. They share the same base URL but are
otherwise independent. Mixing them is the most common source of hard-to-diagnose errors.

### Developer namespace

| Property | Value |
|---|---|
| API key format | `ae_live_...` (set as `X-API-Key` header) |
| Login endpoint | `POST /accounts/v1/api/auth/token/` |
| Profile endpoint | `GET /accounts/v1/api/auth/me/` |
| Token refresh | `POST /accounts/v1/api/auth/token/refresh/` |
| localStorage keys | `dev_access`, `dev_refresh` |
| Grants access to | Custom Models, JSON DB, all management endpoints |
| Identifies | The platform owner (you, the developer) |
| Client to use | `devClient` from `src/api/client.js` |

### AppUser (SDK) namespace

| Property | Value |
|---|---|
| API key format | `ae-...` (set as `X-API-Key` header) |
| Login endpoint | `POST /api/v1/sdk/auth/login/` |
| Profile endpoint | `GET /api/v1/sdk/auth/me/` |
| Token refresh | `POST /api/v1/sdk/auth/token/refresh/` |
| localStorage keys | `sdk_access`, `sdk_refresh` |
| Grants access to | `/api/v1/sdk/` endpoints **only** |
| Identifies | One of your app's end-users |
| Client to use | `sdkClient` from `src/api/client.js` |

### The rule that must never be violated

```
Custom Models (/api/v1/custom/...) accept ONLY developer credentials (devClient).
```

If you pass an AppUser JWT to a Custom Model endpoint, the API returns:
```json
{"detail": "Given token is not valid for any type"}
```

This looks like an auth error but means **WRONG TOKEN TYPE**, not an expired token. Do not
attempt a refresh. The fix is to switch to `devClient`.

This means: even when an end-user is the actor (submitting a form, viewing their own records),
the API call to Custom Models **must use `devClient`**. The AppUser's identity is tracked by
writing their numeric ID into a TEXT field (`creator_app_user_id`) on the record — not by using
their JWT.

---

## 3. AppUser ID field type — the second most common error

AppUser IDs from the SDK login response (`data.user.id`) are **plain integers**: `42`, `107`, etc.
They are **not UUIDs**.

### Correct pattern (in any page or API file)
```js
creator_app_user_id: String(sdkUser.id)  // → "42"
```

### What happens if you get this wrong

| Mistake | Symptom |
|---|---|
| Declare field as UUID type in APIEngine dashboard | 500 on every write, no useful error message |
| Pass `sdkUser.id` directly (integer) | May work sometimes, fails inconsistently |
| Declare field as NUMBER type | Causes filter failures (comparing "42" vs 42) |

**Always**: declare AppUser ID fields as `TEXT` and always call `String(sdkUser.id)`.

---

## 4. How to adapt this template to a new domain

The auth wiring (`client.js`, `AuthContext.jsx`) never changes. Only the model files and pages change.

### Step-by-step

**a. Identify your custom models and their fields**

Decide what objects your domain needs. Example: instead of `items` and `reviews`, a job board would
use `jobs` and `applications`.

**b. Create the model in the APIEngine dashboard**

Go to APIEngine → Custom Objects → Create Model. Add fields following this type reference (see
section 6). Create one model at a time and note its slug.

**c. Copy `items.js` and rename**

```js
// src/api/jobs.js
const BASE = `/api/v1/custom/${NS}/models/your-model-slug`;
export const listJobs    = (params = {}) => devClient.get(`${BASE}/view/records/`, { params });
export const createJob   = (data)        => devClient.post(`${BASE}/records/`, data);
export const updateJob   = (uuid, data)  => devClient.patch(`${BASE}/records/${uuid}/`, data);
export const deleteJob   = (uuid)        => devClient.delete(`${BASE}/records/${uuid}/`);
```

**d. Update pages with new field names**

Replace `title`, `description`, `status` with your model's field names. Keep the `f()` helper
(`const f = (record, key) => record?.fields?.[key] ?? record?.[key]`) — it handles both flat
and nested field response shapes.

**e. Update the creator field**

Always include a `TEXT` field for the AppUser ID and always write `String(sdkUser.id)` to it:
```js
await createJob({
  title: formTitle,
  creator_app_user_id: String(sdkUser.id),  // TEXT field, String(), not integer
  creator_email: sdkUser.email,
});
```

**f. The auth and client wiring never changes**

Do not modify `client.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, or `auth.js`.
These files work for any domain without changes.

---

## 5. Environment variables

Copy `.env.example` to `.env` and fill in real values. All variables are required.

| Variable | What it is | Where to get it |
|---|---|---|
| `VITE_API_KEY` | Developer API key (`ae_live_...`) | APIEngine dashboard → App Settings → API Key |
| `VITE_SDK_API_KEY` | SDK (AppUser) API key (`ae-...`) | APIEngine dashboard → App Settings → SDK Key |
| `VITE_API_NAMESPACE` | Account namespace UUID | APIEngine dashboard → App Settings → Namespace |
| `VITE_APP_NAME` | Display name in the navbar | Set to anything |

The namespace UUID scopes all Custom Model paths:
```
/api/v1/custom/{VITE_API_NAMESPACE}/models/{model-slug}/records/
```

---

## 6. Custom Model field types reference

When creating a model in the APIEngine dashboard, use these field types:

| Type | Use for | Notes |
|---|---|---|
| `TEXT` | Short strings, names, slugs, status values | Also use for AppUser IDs — see warning below |
| `LONG_TEXT` | Paragraphs, descriptions, body content | No length limit |
| `NUMBER` | Integers and decimals | Use for ratings, prices, counts |
| `BOOLEAN` | True/false flags | |
| `DATE` | Dates without time | ISO 8601 string on write |
| `UUID` | Linking to other Custom Model records | Use for cross-model references, NOT for AppUser IDs |

### ⚠️ Critical: AppUser ID fields must be TEXT, not UUID

AppUser IDs are integers (e.g. `42`). UUID fields expect a UUID format (`xxxxxxxx-xxxx-...`).
If you declare an AppUser ID field as UUID and write `String(42)` to it, the API returns a
500 with no useful error message. Declare these fields as `TEXT`.

---

## 7. Server-side filter pattern

Always filter Custom Model records on the server, not in JavaScript.

### Correct — server-side filter
```js
// Returns only records where creator_app_user_id equals this user's ID
const { data } = await listItems({ creator_app_user_id: String(sdkUser.id) });

// Returns only items waiting for review
const { data } = await listItems({ status: 'under_review' });
```

The params object is sent as query string parameters to the `/view/records/` endpoint,
which applies them on the database side.

### Wrong — client-side filter (do not do this)
```js
// Fetches ALL records, then discards most of them — wastes bandwidth and won't scale
const { data } = await listItems();
const mine = data.results.filter(r => r.creator_app_user_id === String(sdkUser.id));
```

Client-side filtering is only acceptable for JSON DB (which stores small config datasets
like roles and feature flags, not user-generated records).

---

## 8. Error handling pattern

Every API call in every page must follow this pattern:

```js
async function handleCreate(e) {
  e.preventDefault();
  setError(null);
  setLoading(true);
  try {
    const { data } = await createItem({ ... });
    // handle success
  } catch (e) {
    setError(e.apiMessage);  // ← always use e.apiMessage, never e.message
  } finally {
    setLoading(false);
  }
}
```

`e.apiMessage` is set by `classifyApiError()` in `client.js` and always contains a
human-readable, actionable string. Never use `e.message` or generic "Something went wrong".

### What each status code means

| Code | `e.apiMessage` | What to do |
|---|---|---|
| Network | `"Network error — check your connection."` | Check connectivity |
| 400 | Field-level messages joined | Show in form, not a toast |
| 401 + "not valid for any type" | `"Wrong credential type — developer credentials required here."` | Switch to devClient |
| 401 other | `"Session expired — please log in again."` | Redirect to login |
| 403 | `"Access denied."` | Check user permissions |
| 404 | `"Not found — the resource may have been deleted."` | Refresh the list |
| 500 | `"Server error — possible field type mismatch on write."` | Check field types |

---

## 9. Common mistakes and exact symptoms

### Mistake 1: Using sdkClient for a Custom Model write

```js
// WRONG — sdkClient cannot access /api/v1/custom/... endpoints
const { data } = await sdkClient.post(`${BASE}/records/`, payload);
```

**Symptom:** `{"detail": "Given token is not valid for any type"}`  
**Fix:** Replace `sdkClient` with `devClient`. Do not retry the request.

---

### Mistake 2: UUID field type for AppUser ID

```
// WRONG — In the APIEngine dashboard: field type = UUID, value = "42"
creator_app_user_id: String(sdkUser.id)  // "42" is not a valid UUID
```

**Symptom:** HTTP 500 with no body or a generic server error. No field-level error message.  
**Fix:** Delete the field in the dashboard, recreate it as type `TEXT`, re-deploy.

---

### Mistake 3: Client-side filtering instead of server-side

```js
// WRONG
const { data } = await listItems();
const mine = data.results.filter(r => r.creator_app_user_id === String(sdkUser.id));
```

**Symptom:** Works correctly on small datasets, returns incomplete results when there are
more records than the page size.  
**Fix:** Pass the filter as a param: `listItems({ creator_app_user_id: String(sdkUser.id) })`.

---

## 10. JSON DB — when to use it instead of a Custom Model

**Use JSON DB** (`/api/v1/db/{NAMESPACE}/{slug}/`) for:
- User roles and permission assignments (like this template's `user-roles` collection)
- Per-user settings and preferences
- Feature flags
- App configuration values
- Counters and simple accumulators

**Use Custom Models** for:
- Anything with many records per user (items, orders, submissions)
- Anything you need to filter by field value on the server
- Anything you need to sort, paginate, or aggregate
- Anything where you need cross-model linking via UUID fields

JSON DB records don't support server-side filtering — you get the whole collection and filter
in JavaScript. This is fine for 10–200 config records; it breaks down for 10,000 user records.

---

## Quick start

```bash
git clone https://github.com/TheAPIEngine/apiengine-react-starter
cd apiengine-react-starter
npm install
cp .env.example .env
# Edit .env with your APIEngine keys and namespace UUID
npm run dev
```

Before the app will work end-to-end, create these two Custom Models in your APIEngine dashboard:

**template-items** (slug: `template-items`)
| Field | Type | Required |
|---|---|---|
| title | TEXT | yes |
| description | LONG_TEXT | no |
| status | TEXT | yes |
| creator_app_user_id | TEXT | yes |
| creator_email | TEXT | no |

**template-reviews** (slug: `template-reviews`)
| Field | Type | Required |
|---|---|---|
| item_uuid | TEXT | yes |
| rating | NUMBER | yes |
| feedback | LONG_TEXT | no |
| reviewer_app_user_id | TEXT | yes |
| reviewer_name | TEXT | no |

Also create a JSON DB collection with slug `user-roles` in your APIEngine dashboard.

---

## File structure

```
src/
├── api/
│   ├── client.js        ← Two Axios instances + classifyApiError. Never edit for domain changes.
│   ├── auth.js          ← Dev + SDK auth endpoints
│   ├── items.js         ← Custom Model CRUD pattern (copy this for every new model)
│   ├── reviews.js       ← Second Custom Model (demonstrates cross-model linking)
│   └── roles.js         ← JSON DB role management
├── context/
│   └── AuthContext.jsx  ← Dual session state. Never edit for domain changes.
├── components/
│   ├── Layout.jsx
│   ├── Navbar.jsx
│   ├── ProtectedRoute.jsx
│   └── ErrorBanner.jsx
└── pages/
    ├── Landing.jsx
    ├── auth/            ← Login (toggle dev/sdk) + Signup + OTP verify
    ├── user/            ← AppUser dashboard: list own items, create new
    ├── reviewer/        ← Review queue: items under_review, submit reviews
    └── admin/           ← All items + status management + role assignment
```
