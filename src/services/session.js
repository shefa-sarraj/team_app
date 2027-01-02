/**
 * session — who is signed in, kept in localStorage so a reload stays signed in.
 *
 * The session is `{ token, user }` from the API's /api/auth routes, or null.
 * Listeners hear every change, with a reason when the API ended it (an
 * expired token), so the sign-in page can say why the user is back there.
 */

const STORAGE_KEY = 'team-app.session'
const listeners = new Set()

function read() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return session?.token && session?.user ? session : null
  } catch {
    return null
  }
}

let current = read()

export function getSession() {
  return current
}

export function getToken() {
  return current?.token ?? null
}

function notify(reason) {
  listeners.forEach((listener) => listener(current, reason))
}

export function saveSession(session) {
  current = session
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  notify(null)
}

export function clearSession(reason = null) {
  if (!current) return
  current = null
  localStorage.removeItem(STORAGE_KEY)
  notify(reason)
}

export function onSessionChange(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
