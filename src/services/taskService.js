/**
 * taskService — the only place that knows about the backend's HTTP contract.
 *
 * Every function unwraps the unified { success, data, message } envelope and
 * throws a plain Error(message) when the request fails, so callers (useTasks)
 * only ever deal with either a resolved value or a rejected promise. When the
 * backend can't be reached at all, it falls back to demoStore (see below).
 *
 * Without VITE_API_BASE_URL there is no backend to call: every visitor gets
 * their own board, saved in their browser by demoStore. This is how the public
 * deployment runs.
 *
 * The frontend and backend run on different origins with no Vite dev proxy
 * configured (per specs/002-task-crud-frontend/research.md — CORS on the
 * backend handles this instead), so requests target the backend's own origin
 * directly rather than a relative path.
 */

import * as demoStore from './demoStore'

const API_ORIGIN = import.meta.env.VITE_API_BASE_URL || ''
const API_BASE = `${API_ORIGIN}/api/tasks`
const REQUEST_TIMEOUT_MS = 8000

/**
 * Demo mode. When the backend can't be reached at all (offline, asleep,
 * removed, or a CORS failure), the board switches to demoStore for the rest
 * of the visit instead of showing an empty board full of errors. A real API
 * answer — even an error such as a failed validation — never triggers it.
 * VITE_DEMO_MODE=true, or no VITE_API_BASE_URL, starts in this mode without
 * trying the API.
 */
let demoMode = import.meta.env.VITE_DEMO_MODE === 'true' || !API_ORIGIN
const demoListeners = new Set()

export function isDemoMode() {
  return demoMode
}

export function onDemoModeChange(listener) {
  demoListeners.add(listener)
  return () => demoListeners.delete(listener)
}

function enterDemoMode() {
  if (demoMode) return
  demoMode = true
  demoListeners.forEach((listener) => listener(true))
}

// Thrown for "no usable answer from the server", as opposed to an API error.
class UnreachableError extends Error {}

async function request(url, options) {
  let response
  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  } catch {
    throw new UnreachableError('API unreachable')
  }

  let body
  try {
    body = await response.json()
  } catch {
    throw new UnreachableError('API returned no JSON')
  }

  if (!response.ok || !body.success) {
    throw new Error(body.message || 'Request failed')
  }
  return body.data
}

// Runs the API call, or the matching demoStore call once in demo mode.
async function withFallback(apiCall, demoCall) {
  if (demoMode) return demoCall()
  try {
    return await apiCall()
  } catch (error) {
    if (!(error instanceof UnreachableError)) throw error
    enterDemoMode()
    return demoCall()
  }
}

// 'all' is the frontend's own "no filter on this field" sentinel — the
// backend's priority enum would reject it, so a key is omitted entirely
// whenever its value is 'all', empty, or undefined, rather than sent as-is.
function buildQuery(filters = {}) {
  const params = new URLSearchParams()
  if (filters.priority && filters.priority !== 'all') {
    params.set('priority', filters.priority)
  }
  if (filters.assignee && filters.assignee !== 'all') {
    params.set('assignee', filters.assignee)
  }
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function listTasks(filters = {}) {
  return withFallback(
    () => request(`${API_BASE}${buildQuery(filters)}`),
    () => demoStore.listTasks(filters),
  )
}

export function listAssignees() {
  return withFallback(
    () => request(`${API_BASE}/assignees`),
    () => demoStore.listAssignees(),
  )
}

export function createTask(values) {
  return withFallback(
    () =>
      request(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      }),
    () => demoStore.createTask(values),
  )
}

export function updateTask(id, changes) {
  return withFallback(
    () =>
      request(`${API_BASE}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      }),
    () => demoStore.updateTask(id, changes),
  )
}

export function deleteTask(id) {
  return withFallback(
    () => request(`${API_BASE}/${id}`, { method: 'DELETE' }),
    () => demoStore.deleteTask(id),
  )
}
