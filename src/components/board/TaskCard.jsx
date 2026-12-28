/**
 * TaskCard — one task as it appears inside a column.
 *
 * Props:
 *   - task     : Task              the record to display
 *   - onEdit   : (task) => void    called when the Edit button is clicked
 *   - onDelete : (task) => void    called when the Delete button is clicked
 *                                  (App shows a confirmation before removing)
 *
 * Shows the title (a button that opens the edit form), a 1–3 bar priority
 * signal, a delete button, the description, a progress bar tinted by status,
 * and a footer with the assignee and due date. Overdue due dates (on tasks
 * that aren't done) are highlighted.
 *
 * The card is draggable: on drag start it writes its id into the drag
 * payload; BoardColumn reads that id on drop and calls moveTask.
 */

import { useState } from 'react'
import { COLUMNS_BY_ID, PRIORITIES } from '../../constants/board'
import { formatDate, isTaskOverdue } from '../../utils/formatDate'
import Avatar from '../common/Avatar'

function PrioritySignal({ priority }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-medium ${priority.textClass}`}
      title={`${priority.label} priority`}
    >
      <span className="flex items-end gap-[2px]" aria-hidden="true">
        {[1, 2, 3].map((level) => (
          <span
            key={level}
            className={`w-[3px] rounded-sm ${
              level <= priority.bars ? priority.barClass : 'bg-slate-200 dark:bg-slate-700'
            }`}
            style={{ height: `${4 + level * 3}px` }}
          />
        ))}
      </span>
      {priority.label}
    </span>
  )
}

function TaskCard({ task, onEdit, onDelete }) {
  const priority = PRIORITIES[task.priority] ?? PRIORITIES.medium
  const column = COLUMNS_BY_ID[task.status] ?? COLUMNS_BY_ID.todo
  const progress = Math.min(100, Math.max(0, task.progress ?? 0))
  const overdue = isTaskOverdue(task)
  const [isDragging, setIsDragging] = useState(false)

  function handleDragStart(event) {
    event.dataTransfer.setData('text/plain', task.id)
    event.dataTransfer.effectAllowed = 'move'
    setIsDragging(true)
  }

  return (
    <article
      draggable
      onDragStart={handleDragStart}
      onDragEnd={() => setIsDragging(false)}
      className={`group cursor-grab rounded-xl bg-white p-4 ring-1 ring-slate-200 transition-shadow duration-150 hover:shadow-[0_10px_24px_-12px_rgb(18_26_43/0.35)] hover:ring-slate-300 active:cursor-grabbing dark:bg-slate-800 dark:ring-slate-700/80 dark:hover:ring-slate-600 ${
        isDragging ? 'rotate-1 opacity-40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[15px] leading-snug font-semibold text-slate-900 dark:text-slate-50">
          {/* The title is the edit control: click or press Enter to open the task. */}
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="rounded text-left hover:underline hover:decoration-slate-300 hover:underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 dark:hover:decoration-slate-600"
          >
            {task.title}
          </button>
        </h3>
        <div className="flex shrink-0 items-center gap-1">
          <PrioritySignal priority={priority} />
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Delete ${task.title}`}
            title="Delete task"
            className="-mr-1.5 -mt-0.5 rounded-md p-1 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 [@media(hover:none)]:opacity-100 dark:text-slate-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 4.5h10M6.5 4.5V3.25c0-.4.3-.75.75-.75h1.5c.4 0 .75.35.75.75V4.5M4.5 4.5l.6 8.3c.05.4.4.7.8.7h4.2c.4 0 .75-.3.8-.7l.6-8.3"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {task.description}
        </p>
      )}

      <div className="mt-3.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">Progress</span>
          <span className="font-semibold text-slate-700 tabular-nums dark:text-slate-200">
            {progress}%
          </span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label={`${task.title} progress`}
        >
          <div className={`h-full rounded-full ${column.bar}`} style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 text-sm">
        <span className="flex min-w-0 items-center gap-2 text-slate-600 dark:text-slate-300">
          <Avatar name={task.assignee} />
          <span className="truncate">{task.assignee}</span>
        </span>
        {task.dueDate && (
          <span
            className={`inline-flex shrink-0 items-center gap-1 ${
              overdue
                ? 'rounded-md bg-rose-50 px-1.5 py-0.5 font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2.75 6.5h10.5M5 2.75v2M11 2.75v2M3.25 4h9.5a.75.75 0 0 1 .75.75v8a.75.75 0 0 1-.75.75h-9.5a.75.75 0 0 1-.75-.75v-8A.75.75 0 0 1 3.25 4Z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {overdue && <span className="sr-only">Overdue, was due </span>}
            {formatDate(task.dueDate)}
          </span>
        )}
      </div>
    </article>
  )
}

export default TaskCard
