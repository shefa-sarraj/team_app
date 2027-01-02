/**
 * api — the one place that talks HTTP to the backend.
 *
 * `request` unwraps the { success, data, message } envelope and throws a plain
 * Error(message) for an API error, or an UnreachableError when there is no
 * usable answer at all (offline, timed out, CORS failure). It sends the login
 * token when there is one, and a 401 to a signed-in request ends the session.
 *
 * The frontend and backend run on different origins (CORS on the backend
 * allows it), so URLs are built from the backend's own origin.
 */

import { clearSession, getToken } from './session'

export const API_ORIGIN = import.meta.env.VITE_API_BASE_URL || ''

/**
 * Accounts need the API. Without VITE_API_BASE_URL (or with VITE_DEMO_MODE),
 * the board runs without sign-in and keeps tasks in the browser.
 */
export const ACCOUNTS_ENABLED = Boolean(API_ORIGIN) && import.meta.env.VITE_DEMO_MODE !== 'true'

const DEFAULT_TIMEOUT_MS = 8000

// Thrown for "no usable answer from the server", as opposed to an API error.
export class UnreachableError extends Error {}

export async function request(path, { body, timeout = DEFAULT_TIMEOUT_MS, ...options } = {}) {
  const token = getToken()
  const headers = { ...options.headers }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_ORIGIN}${path}`, {
      ...options,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    })
  } catch {
    throw new UnreachableError("Can't reach the server")
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new UnreachableError('The server sent an unexpected answer')
  }

  if (!response.ok || !payload.success) {
    const message = payload.message || 'Request failed'
    // The token was refused (expired, or the account is gone): sign out.
    if (response.status === 401 && token) clearSession(message)
    throw new Error(message)
  }
  return payload.data
}
