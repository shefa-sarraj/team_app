/**
 * StatsRow — the summary above the board.
 *
 * Props:
 *   - tasks : Task[]   the tasks the board currently shows (filters applied)
 *
 * One wide "flow" card: a segmented bar showing how the shown tasks split
 * between to do, in progress and done, plus the average progress. Next to it,
 * three quiet counts: in progress, due this week, overdue.
 */

import { COLUMNS } from '../../constants/board'
import { isTaskDueSoon, isTaskOverdue } from '../../utils/formatDate'

function FlowCard({ tasks }) {
  const total = tasks.length
  const counts = COLUMNS.map((column) => ({
    ...column,
    count: tasks.filter((task) => task.status === column.id).length,
  }))
  const done = counts.find((column) => column.id === 'done').count
  const averageProgress = total
    ? Math.round(tasks.reduce((sum, task) => sum + (task.progress ?? 0), 0) / total)
    : 0

  return (
    <section
      aria-label="Board progress"
      className="rounded-2xl bg-slate-900 p-5 text-white col-span-3 xl:col-span-2 dark:bg-slate-100 dark:text-slate-900"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="font-display text-[2.1rem] leading-none font-bold tracking-tight">
          {done}
          <span className="text-slate-400 dark:text-slate-500"> of {total}</span>
          <span className="ml-2 align-middle text-base font-semibold text-slate-300 dark:text-slate-600">
            {total === 1 ? 'task done' : 'tasks done'}
          </span>
        </p>
        <p className="text-sm text-slate-300 dark:text-slate-600">
          Average progress{' '}
          <span className="font-semibold text-saffron-300 tabular-nums dark:text-saffron-700">{averageProgress}%</span>
        </p>
      </div>

      <div
        className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-700 dark:bg-slate-300"
        role="img"
        aria-label={counts.map((column) => `${column.title}: ${column.count}`).join(', ')}
      >
        {total > 0 && (
          <div className="animate-flow-in flex w-full gap-0.5">
            {counts
              .filter((column) => column.count > 0)
              .map((column) => (
                <span
                  key={column.id}
                  className={`h-full first:rounded-l-full last:rounded-r-full ${column.bar}`}
                  style={{ width: `${(column.count / total) * 100}%` }}
                />
              ))}
          </div>
        )}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-300 dark:text-slate-600">
        {counts.map((column) => (
          <li key={column.id} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${column.dot}`} />
            {column.title}
            <span className="font-semibold text-white tabular-nums dark:text-slate-900">{column.count}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CountCard({ label, value, hint, tone = 'default' }) {
  const valueClass =
    tone === 'alert' && value > 0
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-slate-900 dark:text-slate-50'

  return (
    <section className="flex flex-col justify-between rounded-2xl bg-white p-3.5 ring-1 sm:p-5 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h2 className="text-[13px] leading-tight font-medium text-slate-500 sm:text-sm dark:text-slate-400">{label}</h2>
      <p className={`font-display mt-2 text-[1.7rem] leading-none sm:mt-3 sm:text-[2.1rem] font-bold tracking-tight tabular-nums ${valueClass}`}>
        {value}
      </p>
      <p className="mt-2 hidden text-sm text-slate-400 sm:block dark:text-slate-500">{hint}</p>
    </section>
  )
}

function StatsRow({ tasks = [] }) {
  const inProgress = tasks.filter((task) => task.status === 'in-progress').length
  const dueSoon = tasks.filter((task) => isTaskDueSoon(task)).length
  const overdue = tasks.filter((task) => isTaskOverdue(task)).length

  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-4 xl:grid-cols-5">
      <FlowCard tasks={tasks} />
      <CountCard label="In progress" value={inProgress} hint="Being worked on now" />
      <CountCard label="Due this week" value={dueSoon} hint="In the next 7 days" />
      <CountCard
        label="Overdue"
        value={overdue}
        hint={overdue > 0 ? 'Past the due date' : 'Nothing late'}
        tone="alert"
      />
    </div>
  )
}

export default StatsRow
