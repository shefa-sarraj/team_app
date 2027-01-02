/**
 * Board — the app's dashboard layout.
 *
 * Props:
 *   - tasks           : Task[]              the already-filtered list
 *   - allTasks        : Task[]              every task, for the sidebar team counts
 *   - isLoading       : boolean
 *   - isDemo          : boolean             true when tasks live in this browser (no API)
 *   - filters         : { priority, assignee }
 *   - assigneeOptions : string[]
 *   - theme           : 'light' | 'dark'
 *   - onToggleTheme   : () => void
 *   - onFilterChange  : (nextFilters) => void
 *   - onAddTask       : () => void          opens the "new task" form
 *   - onEditTask      : (task) => void      opens the "edit task" form
 *   - onDeleteTask    : (task) => void      asks App to confirm + delete
 *   - onMoveTask      : (id, status) => void   drag-and-drop between columns
 *   - account         : { user, onSignOut, onSignIn }   see Sidebar
 *
 * Layout: a sidebar (large screens) with the team list as the assignee filter,
 * and a main area with the page header, the stats row, the filter bar and one
 * BoardColumn per entry in COLUMNS. Below `lg` the sidebar gives way to a top
 * bar and the filter bar shows the assignee select instead.
 */

import { COLUMNS } from '../../constants/board'
import Button from '../common/Button'
import ThemeToggle from '../common/ThemeToggle'
import FilterBar from '../filters/FilterBar'
import Sidebar, { SignOutIcon } from '../layout/Sidebar'
import StatsRow from '../stats/StatsRow'
import BoardColumn from './BoardColumn'

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

// One row per assignee: how many of their tasks are still open, busiest first.
function buildTeam(allTasks, assigneeOptions) {
  return assigneeOptions
    .map((name) => {
      const theirs = allTasks.filter((task) => task.assignee === name)
      return {
        name,
        total: theirs.length,
        open: theirs.filter((task) => task.status !== 'done').length,
      }
    })
    .sort((a, b) => b.open - a.open || a.name.localeCompare(b.name))
}

function Board({
  tasks = [],
  allTasks = [],
  isLoading = false,
  isDemo = false,
  filters,
  assigneeOptions = [],
  theme,
  onToggleTheme,
  onFilterChange,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onMoveTask,
  account = { user: null },
}) {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
  const heading = filters.assignee === 'all' ? 'Team board' : `${filters.assignee}'s tasks`

  return (
    <div className="flex min-h-full">
      <Sidebar
        team={buildTeam(allTasks, assigneeOptions)}
        activeAssignee={filters.assignee}
        onSelectAssignee={(assignee) => onFilterChange({ ...filters, assignee })}
        theme={theme}
        onToggleTheme={onToggleTheme}
        isDemo={isDemo}
        account={account}
      />

      <div className="min-w-0 flex-1">
        {/* Top bar for small screens, where the sidebar is hidden. */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-100/90 px-4 py-3 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-950/90">
          <p className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Team Task Board
          </p>
          <div className="flex items-center gap-2">
            {isDemo && (
              <span
                title="Your tasks are saved in this browser only."
                className="whitespace-nowrap rounded-full bg-saffron-200/70 px-2.5 py-0.5 text-xs font-medium text-saffron-700 dark:bg-saffron-400/10 dark:text-saffron-200"
              >
                Saved locally
              </span>
            )}
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            {account.user && (
              <button
                type="button"
                onClick={account.onSignOut}
                aria-label={`Sign out ${account.user.name}`}
                title="Sign out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 ring-1 ring-slate-200 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 dark:text-slate-400 dark:ring-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <SignOutIcon />
              </button>
            )}
            {!account.user && account.onSignIn && (
              <Button size="sm" onClick={account.onSignIn}>
                Sign in
              </Button>
            )}
          </div>
        </div>

        <main id="board" className="mx-auto max-w-[90rem] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{today}</p>
              <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-[2.4rem] dark:text-slate-50">
                {heading}
              </h1>
            </div>
            <Button variant="primary" onClick={onAddTask}>
              <PlusIcon />
              New task
            </Button>
          </header>

          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-saffron-500 dark:border-slate-700 dark:border-t-saffron-400" />
              Loading tasks…
            </div>
          ) : (
            <>
              <StatsRow tasks={tasks} />

              <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
                  </span>{' '}
                  on the board. Drag a card to change its status.
                </p>
                <FilterBar
                  filters={filters}
                  assigneeOptions={assigneeOptions}
                  onChange={onFilterChange}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {COLUMNS.map((column) => (
                  <BoardColumn
                    key={column.id}
                    column={column}
                    tasks={tasks.filter((task) => task.status === column.id)}
                    onEditTask={onEditTask}
                    onDeleteTask={onDeleteTask}
                    onMoveTask={onMoveTask}
                  />
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

export default Board
