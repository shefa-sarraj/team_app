/**
 * AuthPage — sign in, create an account, or try the demo.
 *
 * Props:
 *   - notice            : string      set when the API ended the session (an expired
 *                                     or refused token), or ''
 *   - theme, onToggleTheme
 *   - onContinueLocally : () => void  use the board without an account
 *
 * On success authService stores the session and App swaps this page for the
 * board, so there is nothing to do here afterwards. The demo button makes a
 * fresh account with sample tasks, for anyone who wants a look without
 * signing up.
 */

import { useEffect, useState } from 'react'
import { UnreachableError } from '../../services/api'
import * as authService from '../../services/authService'
import Button from '../common/Button'
import ThemeToggle from '../common/ThemeToggle'

const MODES = {
  signIn: { tab: 'Sign in', title: 'Welcome back', submit: 'Sign in' },
  register: { tab: 'Create account', title: 'Create your account', submit: 'Create account' },
}

// After this long, a pending request is probably a cold start: say so.
const SLOW_AFTER_MS = 3000

const fieldClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[15px] text-slate-800 placeholder:text-slate-400 transition-colors focus:border-saffron-400 focus:outline-none focus:ring-2 focus:ring-saffron-400/30 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-saffron-400'
const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-600 dark:text-slate-300'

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

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  )
}

// A still picture of the board for the brand panel: three columns of cards.
function BoardPreview() {
  const columns = [
    { name: 'To do', dot: 'bg-slate-400', cards: [70, 45] },
    { name: 'In progress', dot: 'bg-saffron-400', cards: [60, 35, 80] },
    { name: 'Done', dot: 'bg-leaf-400', cards: [100] },
  ]
  return (
    <div aria-hidden="true" className="grid grid-cols-3 gap-3">
      {columns.map((column) => (
        <div key={column.name} className="rounded-xl bg-white/[0.04] p-2.5 ring-1 ring-white/10">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
            <span className={`h-1.5 w-1.5 rounded-full ${column.dot}`} />
            {column.name}
          </p>
          <div className="space-y-2">
            {column.cards.map((progress, index) => (
              <div key={index} className="rounded-lg bg-slate-800 p-2 ring-1 ring-white/5">
                <div className="h-1.5 w-4/5 rounded-full bg-slate-600" />
                <div className="mt-1.5 h-1.5 w-1/2 rounded-full bg-slate-700" />
                <div className="mt-2.5 h-1 rounded-full bg-slate-700">
                  <div
                    className={`h-1 rounded-full ${progress === 100 ? 'bg-leaf-400' : 'bg-saffron-400'}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function BrandPanel() {
  const points = [
    'Drag tasks between To do, In progress and Done',
    'Track progress and due dates for every task',
    'Your own private board, on any device',
  ]
  return (
    <section className="relative hidden overflow-hidden bg-slate-950 px-12 py-12 text-slate-200 lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-saffron-400/10 blur-3xl"
      />
      <div className="flex items-center gap-3">
        <Logo />
        <p className="font-display text-[17px] font-bold tracking-tight text-white">
          Team Task Board
        </p>
      </div>

      <div className="relative max-w-md">
        <h2 className="font-display text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-white">
          Plan the week with your team.
        </h2>
        <ul className="mt-6 space-y-3">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-[15px] text-slate-300">
              <svg
                className="mt-0.5 shrink-0 text-saffron-400"
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="m5 10.5 3.2 3L15 6.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {point}
            </li>
          ))}
        </ul>
        <div className="mt-10">
          <BoardPreview />
        </div>
      </div>

      <p className="text-sm text-slate-500">React, FastAPI and PostgreSQL.</p>
    </section>
  )
}

function PasswordField({ mode, value, onChange }) {
  const [isVisible, setIsVisible] = useState(false)
  const isNew = mode === 'register'
  return (
    <div>
      <label htmlFor="auth-password" className={labelClass}>
        Password
      </label>
      <div className="relative">
        <input
          id="auth-password"
          name="password"
          type={isVisible ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          required
          minLength={isNew ? 8 : undefined}
          maxLength={128}
          value={value}
          onChange={onChange}
          aria-describedby={isNew ? 'auth-password-hint' : undefined}
          className={`${fieldClass} pr-16`}
        />
        <button
          type="button"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-pressed={isVisible}
          className="absolute inset-y-1 right-1 rounded-md px-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
        >
          {isVisible ? 'Hide' : 'Show'}
        </button>
      </div>
      {isNew && (
        <p id="auth-password-hint" className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          At least 8 characters.
        </p>
      )}
    </div>
  )
}

function AuthPage({ notice = '', theme, onToggleTheme, onContinueLocally }) {
  const [mode, setMode] = useState('signIn')
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  // Which action is running: 'form', 'demo' or null.
  const [pending, setPending] = useState(null)
  const [isSlow, setIsSlow] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!pending) return undefined
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
    return () => {
      clearTimeout(timer)
      setIsSlow(false)
    }
  }, [pending])

  function switchMode(next) {
    setMode(next)
    setError('')
  }

  function handleChange(event) {
    const { name, value } = event.target
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  async function run(kind, action) {
    setPending(kind)
    setError('')
    try {
      await action()
      // Signed in: App replaces this page with the board.
    } catch (caught) {
      setError(
        caught instanceof UnreachableError
          ? "Can't reach the server right now. Try again in a moment, or continue without an account."
          : caught.message,
      )
      setPending(null)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    const email = values.email.trim()
    run('form', () =>
      mode === 'register'
        ? authService.register({ name: values.name.trim(), email, password: values.password })
        : authService.login({ email, password: values.password }),
    )
  }

  const copy = MODES[mode]
  const isBusy = pending !== null

  return (
    <div className="flex min-h-full">
      <BrandPanel />

      <main className="relative flex flex-1 flex-col px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-3 lg:hidden">
            <Logo />
            <p className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Team Task Board
            </p>
          </div>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            {copy.title}
          </h1>
          <p className="mt-2 text-[15px] text-slate-500 dark:text-slate-400">
            {mode === 'register'
              ? 'Your board starts empty and only you can see it.'
              : 'Sign in to see your board.'}
          </p>

          {/* Demo first: most visitors just want a look. */}
          <div className="mt-7 rounded-xl bg-saffron-200/50 p-4 ring-1 ring-saffron-300/60 dark:bg-saffron-400/10 dark:ring-saffron-400/20">
            <p className="text-[15px] font-semibold text-slate-900 dark:text-slate-50">
              Just looking around?
            </p>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              Open a sample board with 7 tasks. No sign-up; it&apos;s deleted after 24 hours.
            </p>
            <Button
              variant="primary"
              className="mt-3 w-full"
              disabled={isBusy}
              onClick={() => run('demo', authService.startDemo)}
            >
              {pending === 'demo' && <Spinner />}
              Try the demo
            </Button>
          </div>

          <div
            role="group"
            aria-label="Sign in or create an account"
            className="mt-7 grid grid-cols-2 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800"
          >
            {Object.entries(MODES).map(([key, item]) => (
              <button
                key={key}
                type="button"
                aria-pressed={mode === key}
                onClick={() => switchMode(key)}
                className={`rounded-md py-1.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 ${
                  mode === key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-50'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {item.tab}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {notice && !error && (
              <p
                role="status"
                className="rounded-lg bg-slate-200/70 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Your session has ended. Please sign in again.
              </p>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30"
              >
                {error}
              </p>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className={labelClass}>
                  Name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={60}
                  value={values.name}
                  onChange={handleChange}
                  className={fieldClass}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className={labelClass}>
                Email
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={values.email}
                onChange={handleChange}
                className={fieldClass}
              />
            </div>

            <PasswordField mode={mode} value={values.password} onChange={handleChange} />

            <Button type="submit" variant="secondary" className="w-full py-2.5" disabled={isBusy}>
              {pending === 'form' && <Spinner />}
              {copy.submit}
            </Button>

            {isSlow && (
              <p role="status" className="text-center text-sm text-slate-500 dark:text-slate-400">
                Waking up the server, this can take a few seconds…
              </p>
            )}
          </form>

          <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Prefer not to sign up?{' '}
            <button
              type="button"
              onClick={onContinueLocally}
              className="font-semibold text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-slate-900 hover:decoration-saffron-400 dark:text-slate-200 dark:decoration-slate-600 dark:hover:text-white"
            >
              Continue without an account
            </button>
            <span className="mt-1 block text-xs">Tasks are then saved in this browser only.</span>
          </p>
        </div>
      </main>
    </div>
  )
}

export default AuthPage
