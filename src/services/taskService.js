/**
 * taskService — the task calls the board makes.
 *
 * With accounts (VITE_API_BASE_URL set), every call goes to the API as the
 * signed-in user (api.js adds the token), so each person has their own tasks.
 *
 * Browser storage: without an API, or when someone picks "Continue without an
 * account", tasks live in this browser instead (demoStore). The same happens
 * for the rest of a visit if the API can't be reached at all, so the board
 * never turns into an empty page full of errors. A real API answer, even an
 * error such as a failed validation, never triggers it.
 */

import { ACCOUNTS_ENABLED, UnreachableError, request } from './api'
import * as demoStore from './demoStore'

const MODE_KEY = 'team-app.mode'

let demoMode = !ACCOUNTS_ENABLED || localStorage.getItem(MODE_KEY) === 'local'
const demoListeners = new Set()

export function isDemoMode() {
  return demoMode
}

export function onDemoModeChange(listener) {
  demoListeners.add(listener)
  return () => demoListeners.delete(listener)
}

function setDemoMode(next) {
  if (demoMode === next) return
  demoMode = next
  demoListeners.forEach((listener) => listener(next))
}

/** Switches to (or back from) keeping tasks in this browser, remembered on reload. */
export function setBrowserStorage(enabled) {
  if (enabled) localStorage.setItem(MODE_KEY, 'local')
  else localStorage.removeItem(MODE_KEY)
  setDemoMode(enabled || !ACCOUNTS_ENABLED)
}

// Runs the API call, or the matching demoStore call in browser-storage mode.
async function withFallback(apiCall, demoCall) {
  if (demoMode) return demoCall()
  try {
    return await apiCall()
  } catch (error) {
    if (!(error instanceof UnreachableError)) throw error
    setDemoMode(true)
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
    () => request(`/api/tasks${buildQuery(filters)}`),
    () => demoStore.listTasks(filters),
  )
}

export function listAssignees() {
  return withFallback(
    () => request('/api/tasks/assignees'),
    () => demoStore.listAssignees(),
  )
}

export function createTask(values) {
  return withFallback(
    () => request('/api/tasks', { method: 'POST', body: values }),
    () => demoStore.createTask(values),
  )
}

export function updateTask(id, changes) {
  return withFallback(
    () => request(`/api/tasks/${id}`, { method: 'PUT', body: changes }),
    () => demoStore.updateTask(id, changes),
  )
}

export function deleteTask(id) {
  return withFallback(
    () => request(`/api/tasks/${id}`, { method: 'DELETE' }),
    () => demoStore.deleteTask(id),
  )
}
