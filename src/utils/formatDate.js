/**
 * Small date helpers. Kept separate from components so formatting rules live
 * in one place and are easy to test.
 */

/** "2026-09-12" -> "Sep 12, 2026" (falls back to the raw value if unparseable). */
export function formatDate(isoDate) {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/** True when the due date is before today (used later to flag overdue tasks). */
export function isOverdue(isoDate) {
  if (!isoDate) return false
  const due = new Date(isoDate)
  if (Number.isNaN(due.getTime())) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return due < today
}

/** True when a task is past its due date and not done yet. */
export function isTaskOverdue(task) {
  return task.status !== 'done' && isOverdue(task.dueDate)
}

/** True when a task that isn't done is due today or within the next `days` days. */
export function isTaskDueSoon(task, days = 7) {
  if (task.status === 'done' || !task.dueDate) return false
  const due = new Date(task.dueDate)
  if (Number.isNaN(due.getTime())) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const limit = new Date(today)
  limit.setDate(limit.getDate() + days)
  return due >= today && due <= limit
}
