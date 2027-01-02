/**
 * Sidebar — the app's left rail (large screens only).
 *
 * Props:
 *   - team             : { name, open, total }[]   one row per assignee
 *   - activeAssignee   : string                    'all' or a name
 *   - onSelectAssignee : (name | 'all') => void    filters the board by person
 *   - theme, onToggleTheme
 *   - isDemo           : boolean                   shows the saved-in-this-browser note
 *   - account          : { user, onSignOut, onSignIn }   the signed-in user, or
 *                        user null with onSignIn when tasks are in this browser
 *
 * The team list is the assignee filter: picking a person narrows the board to
 * their tasks, "Everyone" clears it. Each row shows how many of that person's
 * tasks are still open.
 */

import Avatar from '../common/Avatar'
import ThemeToggle from '../common/ThemeToggle'

function Logo() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-saffron-400 text-slate-950">
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="4" height="12" rx="1.2" fill="currentColor" />
        <rect x="8.5" y="4" width="4" height="8" rx="1.2" fill="currentColor" opacity="0.7" />
        <rect x="14" y="4" width="3" height="5" rx="1.2" fill="currentColor" opacity="0.45" />
      </svg>
    </span>
  )
}

function TeamRow({ label, count, isActive, onClick, avatar }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={isActive}
        className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[15px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 ${
          isActive
            ? 'bg-slate-100 font-semibold text-slate-900 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-50 dark:ring-slate-700'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
        }`}
      >
        {avatar}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <span
          className={`text-sm tabular-nums ${
            isActive ? 'text-slate-500 dark:text-slate-300' : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          {count}
        </span>
      </button>
    </li>
  )
}

export function SignOutIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M8 4H5.5A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12 6.5 15.5 10 12 13.5M15.5 10H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function AccountCard({ account }) {
  const { user, onSignOut, onSignIn } = account
  if (!user) {
    if (!onSignIn) return null
    return (
      <button
        type="button"
        onClick={onSignIn}
        className="w-full rounded-lg px-2.5 py-2 text-left text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800"
      >
        Sign in to keep tasks across devices
      </button>
    )
  }
  return (
    <div className="flex items-center gap-2.5 px-1">
      <Avatar name={user.name} size="md" />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-[15px] font-semibold text-slate-900 dark:text-slate-50">
          {user.name}
        </p>
        <p
          className="truncate text-xs text-slate-500 dark:text-slate-400"
          title={user.isDemo ? 'Deleted 24 hours after it was made' : user.email}
        >
          {user.isDemo ? 'Temporary demo account' : user.email}
        </p>
      </div>
      <button type="button" onClick={onSignOut} aria-label="Sign out" title="Sign out" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100">
        <SignOutIcon />
      </button>
    </div>
  )
}

function Sidebar({
  team = [],
  activeAssignee = 'all',
  onSelectAssignee,
  theme,
  onToggleTheme,
  isDemo = false,
  account = { user: null },
}) {
  const openTotal = team.reduce((sum, person) => sum + person.open, 0)

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-300/80 bg-white px-4 py-5 shadow-[4px_0_24px_-12px_rgba(18,26,43,0.18)] lg:flex dark:border-slate-700/70 dark:bg-slate-900 dark:shadow-[4px_0_24px_-12px_rgba(0,0,0,0.6)]">
      <div className="mb-8 flex items-center gap-3 px-1">
        <Logo />
        <div className="leading-tight">
          <p className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Team Task Board
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Small team, one board</p>
        </div>
      </div>

      <nav aria-label="Main">
        <a
          href="#board"
          aria-current="page"
          className="flex items-center gap-2.5 rounded-lg bg-slate-900 px-2.5 py-2 text-[15px] font-semibold text-white dark:bg-slate-100 dark:text-slate-900"
        >
          <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <rect x="2.75" y="3.75" width="4" height="12.5" rx="1.25" stroke="currentColor" strokeWidth="1.5" />
            <rect x="8.75" y="3.75" width="4" height="8.5" rx="1.25" stroke="currentColor" strokeWidth="1.5" />
            <rect x="14.75" y="3.75" width="2.5" height="5.5" rx="1.25" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          Board
        </a>
      </nav>

      <div className="mt-8 min-h-0 flex-1 overflow-y-auto">
        <h2 className="mb-2 px-2.5 text-sm font-semibold text-slate-500 dark:text-slate-400">
          Team
        </h2>
        <ul className="space-y-0.5">
          <TeamRow
            label="Everyone"
            count={openTotal}
            isActive={activeAssignee === 'all'}
            onClick={() => onSelectAssignee('all')}
            avatar={
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <circle cx="6" cy="5.5" r="2.25" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M2 13c.6-2.2 2.1-3.3 4-3.3s3.4 1.1 4 3.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <path d="M10.5 3.6a2.2 2.2 0 0 1 0 4M12 9.9c1 .5 1.7 1.5 2 3.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </span>
            }
          />
          {team.map((person) => (
            <TeamRow
              key={person.name}
              label={person.name}
              count={person.open}
              isActive={activeAssignee === person.name}
              onClick={() => onSelectAssignee(person.name)}
              avatar={<Avatar name={person.name} />}
            />
          ))}
        </ul>
        <p className="mt-2 px-2.5 text-xs text-slate-400 dark:text-slate-500">
          Numbers show open tasks.
        </p>
      </div>

      <div className="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700/70">
        {isDemo && (
          <p className="rounded-lg bg-saffron-200/60 px-3 py-2 text-[13px] leading-snug text-saffron-700 dark:bg-saffron-400/10 dark:text-saffron-200">
            Your tasks are saved in this browser only, so each visitor gets their own board.
          </p>
        )}
        <AccountCard account={account} />
        <div className="flex items-center justify-between px-1">
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {theme === 'dark' ? 'Dark theme' : 'Light theme'}
          </span>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
