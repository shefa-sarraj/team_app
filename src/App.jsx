/**
 * App — picks the screen: the sign-in page or the board.
 *
 *   - Signed in            → the board for that user's own tasks.
 *   - Browser storage      → the board with tasks kept in this browser: when
 *                            there is no API, or the visitor chose to continue
 *                            without an account.
 *   - Otherwise            → the sign-in page (sign in, create an account, or
 *                            try the demo).
 */

import Dashboard from './Dashboard'
import AuthPage from './components/auth/AuthPage'
import { useAuth } from './hooks/useAuth'
import { useTheme } from './hooks/useTheme'
import { ACCOUNTS_ENABLED } from './services/api'

function App() {
  const { theme, toggleTheme } = useTheme()
  const { user, isLocal, notice, signOut, continueLocally, backToSignIn } = useAuth()

  if (user) {
    return (
      <Dashboard
        key={user.id}
        account={{ user, onSignOut: signOut }}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    )
  }

  if (isLocal) {
    return (
      <Dashboard
        key="local"
        account={{ user: null, onSignIn: ACCOUNTS_ENABLED ? backToSignIn : null }}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    )
  }

  return (
    <AuthPage
      notice={notice}
      theme={theme}
      onToggleTheme={toggleTheme}
      onContinueLocally={continueLocally}
    />
  )
}

export default App
