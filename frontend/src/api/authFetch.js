/**
 * api/authFetch.js
 *
 * Same logic as your old auth.js helper functions —
 * just converted to ES module exports so React components can import them.
 *
 * Usage in any component:
 *   import { authFetch, getUser, clearSession } from '../api/authFetch';
 */

// ── Token helpers ─────────────────────────────────────────────────────────────
export function getToken() {
  return localStorage.getItem('qa_token');
}

export function getUser() {
  try { return JSON.parse(localStorage.getItem('qa_user')); }
  catch { return null; }
}

export function setSession(token, user) {
  localStorage.setItem('qa_token', token);
  localStorage.setItem('qa_user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('qa_token');
  localStorage.removeItem('qa_user');
}

export function isAdmin() {
  const u = getUser();
  return !!(u && u.role === 'admin');
}

// ── Authenticated fetch ───────────────────────────────────────────────────────
/**
 * Drop-in replacement for fetch() that:
 * 1. Attaches Authorization: Bearer <token> header automatically
 * 2. Redirects to /login on 401 (expired/invalid token)
 * 3. Throws an Error with the server's message on non-ok responses
 *
 * Usage:
 *   const data = await authFetch('/projects');
 *   const data = await authFetch('/projects', { method: 'POST', body: JSON.stringify({...}) });
 *   const data = await authFetch('/projects/id/bugs', { method: 'POST', body: formData });
 */
export async function authFetch(url, options = {}) {
  const token   = getToken();
  const headers = { ...(options.headers || {}), 'Authorization': 'Bearer ' + token };

  // Don't set Content-Type for FormData — browser sets it with boundary automatically
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res  = await fetch(url, { ...options, headers });
  const data = await res.json();

  if (res.status === 401) {
    clearSession();
    window.location.replace('/login');
    return;
  }

  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}