/**
 * BoardColumn — a single column (To do / In progress / Done).
 *
 * Props:
 *   - column       : one entry from COLUMNS
 *   - tasks        : Task[]          tasks already routed to this column
 *   - onEditTask   : (task) => void  forwarded to each TaskCard
 *   - onDeleteTask : (task) => void  forwarded to each TaskCard
 *   - onMoveTask   : (id, status) => void   called when a card is dropped here
 *
 * Shows the column title with its status color, a count, and a TaskCard per
 * task, with an empty state that says how to fill it.
 *
 * Acts as a drop target. `isDragOver` (local state) only drives the
 * highlight while a card hovers over the column.
 */

import { useState } from 'react'
import TaskCard from './TaskCard'

const EMPTY_HINTS = {
  todo: 'Nothing waiting. Add a task to plan the next piece of work.',
  'in-progress': 'Nobody is on a task. Drag one here to start it.',
  done: 'Finished tasks land here. Drag a task in when it ships.',
}

function BoardColumn({
  column,
  tasks = [],
  onEditTask,
  onDeleteTask,
  onMoveTask,
}) {
  const [isDragOver, setIsDragOver] = useState(false)

  // Required for the column to be a valid drop target.
  function handleDragOver(event) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (!isDragOver) setIsDragOver(true)
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragOver(false)
    const taskId = event.dataTransfer.getData('text/plain')
    if (taskId) onMoveTask(taskId, column.id)
  }

  return (
    <section
      aria-label={column.title}
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={`flex min-h-[14rem] flex-col rounded-2xl p-3 transition-colors duration-150 ${
        isDragOver
          ? 'bg-saffron-200/40 ring-2 ring-saffron-400 dark:bg-saffron-400/10'
          : 'bg-slate-200/50 dark:bg-slate-900'
      }`}
    >
      <header className="mb-3 flex items-center gap-2 px-1.5 pt-1">
        <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
        <h2 className="font-display text-base font-bold tracking-tight text-slate-800 dark:text-slate-100">
          {column.title}
        </h2>
        <span
          className={`ml-auto rounded-full bg-white px-2 py-0.5 text-sm font-semibold tabular-nums ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700 ${column.text}`}
        >
          {tasks.length}
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-2.5">
        {tasks.length === 0 ? (
          <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            {isDragOver ? 'Drop to move it here' : EMPTY_HINTS[column.id]}
          </p>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))
        )}
      </div>
    </section>
  )
}

export default BoardColumn
