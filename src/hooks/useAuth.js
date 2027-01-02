/**
 * useAuth — the signed-in user, and whether tasks are kept in this browser.
 *
 * Returns:
 *   - user            : { id, name, email, isDemo } | null
 *   - isLocal         : true when tasks live in this browser (no account)
 *   - notice          : why the user was signed out (an expired session), or ''
 *   - signOut()       : ends the session and goes back to the sign-in page
 *   - continueLocally(): uses the board without an account
 *   - backToSignIn()  : leaves browser storage for the sign-in page
 *
 * Signing in happens in AuthPage through authService; this hook only listens,
 * so the page and the board stay in step with the stored session.
 */

import { useEffect, useState } from 'react'
import * as authService from '../services/authService'
import { getSession, onSessionChange } from '../services/session'
import * as taskService from '../services/taskService'

export function useAuth() {
  const [session, setSession] = useState(getSession)
  const [isLocal, setIsLocal] = useState(taskService.isDemoMode())
  const [notice, setNotice] = useState('')

  useEffect(
    () =>
      onSessionChange((next, reason) => {
        setSession(next)
        setNotice(reason ?? '')
      }),
    [],
  )
  useEffect(() => taskService.onDemoModeChange(setIsLocal), [])

  function signOut() {
    authService.signOut()
    // A signed-in visit may have fallen back to browser storage; start clean.
    taskService.setBrowserStorage(false)
  }

  return {
    user: session?.user ?? null,
    isLocal,
    notice,
    signOut,
    continueLocally: () => taskService.setBrowserStorage(true),
    backToSignIn: () => taskService.setBrowserStorage(false),
  }
}

export default useAuth
