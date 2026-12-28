/**
 * demoStore — an in-browser stand-in for the backend.
 *
 * taskService switches to it when the API can't be reached (or when
 * VITE_DEMO_MODE=true), so the live demo always shows a working board.
 * It mirrors the backend's behaviour: same task shape, same filters,
 * newest first, and assignees as a sorted list of distinct names.
 * Data is kept in localStorage, so each visitor gets their own board and
 * their changes survive a page reload.
 */

// v2: sample tasks carry progress. A new key gives returning visitors the new sample board.
const STORAGE_KEY = 'team-app:demo-tasks:v2'

// Dates relative to today, so the sample board never goes stale.
function daysFromToday(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60_000).toISOString()
}

function seedTasks() {
  const seed = [
    {
      title: 'Design the onboarding flow',
      progress: 60,
      description: 'Wireframes for sign-up, team invite and first board.',
      assignee: 'Sara Haddad',
      priority: 'high',
      status: 'in-progress',
      dueDate: daysFromToday(3),
    },
    {
      title: 'Set up CI for the API',
      progress: 0,
      description: 'Run lint and tests on every pull request.',
      assignee: 'Omar Khalil',
      priority: 'medium',
      status: 'todo',
      dueDate: daysFromToday(7),
    },
    {
      title: 'Fix date picker on Safari',
      progress: 15,
      description: 'The due date input shows an empty value after editing.',
      assignee: 'Lina Nasser',
      priority: 'high',
      status: 'todo',
      dueDate: daysFromToday(-1),
    },
    {
      title: 'Write the API docs',
      progress: 10,
      description: 'Endpoints, request bodies and error responses.',
      assignee: 'Omar Khalil',
      priority: 'low',
      status: 'todo',
      dueDate: daysFromToday(12),
    },
    {
      title: 'Add dark mode',
      progress: 100,
      description: 'Theme toggle that remembers the choice.',
      assignee: 'Sara Haddad',
      priority: 'medium',
      status: 'done',
      dueDate: daysFromToday(2),
    },
    {
      title: 'Filter tasks by assignee',
      progress: 35,
      description: 'Dropdown with every person who has a task.',
      assignee: 'Lina Nasser',
      priority: 'medium',
      status: 'in-progress',
      dueDate: daysFromToday(5),
    },
    {
      title: 'Prepare the sprint demo',
      progress: 100,
      description: '',
      assignee: 'Yousef Amin',
      priority: 'low',
      status: 'done',
      dueDate: daysFromToday(1),
    },
  ]

  return seed.map((task, index) => {
    const createdAt = minutesAgo((index + 1) * 90)
    return { id: crypto.randomUUID(), ...task, createdAt, updatedAt: createdAt }
  })
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(saved)) return saved
  } catch {
    // Unreadable data: start again from the sample board.
  }
  const tasks = seedTasks()
  save(tasks)
  return tasks
}

function save(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  } catch {
    // Storage full or blocked: the board still works for this visit.
  }
}

let tasks = null

function all() {
  if (!tasks) tasks = load()
  return tasks
}

function commit(next) {
  tasks = next
  save(tasks)
}

function findOrThrow(id) {
  const task = all().find((task) => task.id === id)
  if (!task) throw new Error('Task not found')
  return task
}

export async function listTasks(filters = {}) {
  return all()
    .filter((task) => !filters.priority || filters.priority === 'all' || task.priority === filters.priority)
    .filter((task) => !filters.assignee || filters.assignee === 'all' || task.assignee === filters.assignee)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function listAssignees() {
  return [...new Set(all().map((task) => task.assignee))].sort((a, b) => a.localeCompare(b))
}

export async function createTask(values) {
  const now = new Date().toISOString()
  const task = {
    id: crypto.randomUUID(),
    description: '',
    priority: 'medium',
    status: 'todo',
    dueDate: '',
    progress: 0,
    ...values,
    createdAt: now,
    updatedAt: now,
  }
  commit([task, ...all()])
  return task
}

export async function updateTask(id, changes) {
  const updated = { ...findOrThrow(id), ...changes, updatedAt: new Date().toISOString() }
  commit(all().map((task) => (task.id === id ? updated : task)))
  return updated
}

export async function deleteTask(id) {
  findOrThrow(id)
  commit(all().filter((task) => task.id !== id))
  return null
}
