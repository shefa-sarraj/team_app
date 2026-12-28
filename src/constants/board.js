/**
 * Shared board vocabulary.
 *
 * Everything that describes "what a column is" or "what a priority is" lives
 * here so components never hard-code strings like "in-progress" inline. The
 * ids are the values the backend agrees on.
 */

// The three board columns, in display order.
// `id` matches Task.status so a task can be routed to its column by a lookup.
// Status colors: steel for to do, saffron (the accent) for in progress,
// leaf for done. Each column carries the classes every view needs:
//   dot   — the small status marker
//   bar   — fill of a task's progress bar and of the flow bar segment
//   text  — status-colored text (counts)
export const COLUMNS = [
  {
    id: 'todo',
    title: 'To do',
    dot: 'bg-slate-400',
    bar: 'bg-slate-400 dark:bg-slate-400',
    text: 'text-slate-500 dark:text-slate-400',
  },
  {
    id: 'in-progress',
    title: 'In progress',
    dot: 'bg-saffron-400',
    bar: 'bg-saffron-400',
    text: 'text-saffron-600 dark:text-saffron-300',
  },
  {
    id: 'done',
    title: 'Done',
    dot: 'bg-leaf-500',
    bar: 'bg-leaf-500',
    text: 'text-leaf-600 dark:text-leaf-400',
  },
]

export const COLUMNS_BY_ID = Object.fromEntries(
  COLUMNS.map((column) => [column.id, column]),
)

export const STATUSES = COLUMNS.map((column) => column.id)

// Priority levels. Shown as a 1–3 bar signal glyph rather than a colored
// pill, so priority color never competes with status color. Only high gets a
// color of its own (rose); low and medium use ink.
// `order` sorts high -> low without a magic switch statement.
export const PRIORITIES = {
  low: {
    id: 'low',
    label: 'Low',
    order: 1,
    bars: 1,
    barClass: 'bg-slate-500 dark:bg-slate-300',
    textClass: 'text-slate-500 dark:text-slate-400',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    order: 2,
    bars: 2,
    barClass: 'bg-slate-600 dark:bg-slate-200',
    textClass: 'text-slate-600 dark:text-slate-300',
  },
  high: {
    id: 'high',
    label: 'High',
    order: 3,
    bars: 3,
    barClass: 'bg-rose-500 dark:bg-rose-400',
    textClass: 'text-rose-600 dark:text-rose-400',
  },
}

export const PRIORITY_OPTIONS = Object.values(PRIORITIES)
