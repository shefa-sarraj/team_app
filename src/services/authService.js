/**
 * authService — sign up, sign in, demo accounts and sign out.
 *
 * Each successful call stores the `{ token, user }` the API returns, which
 * signs every later request in (see api.js). The longer timeout covers a cold
 * start: the first request after a quiet spell wakes the server and database.
 */

import { request } from './api'
import { clearSession, saveSession } from './session'

const AUTH_TIMEOUT_MS = 20000

async function signIn(path, body) {
  const session = await request(path, { method: 'POST', body, timeout: AUTH_TIMEOUT_MS })
  saveSession(session)
  return session.user
}

export function register({ name, email, password }) {
  return signIn('/api/auth/register', { name, email, password })
}

export function login({ email, password }) {
  return signIn('/api/auth/login', { email, password })
}

// A fresh account with sample tasks; the API deletes it after 24 hours.
export function startDemo() {
  return signIn('/api/auth/demo')
}

export function signOut() {
  clearSession()
}
