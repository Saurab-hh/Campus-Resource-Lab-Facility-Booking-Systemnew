import { createContext, useContext, useEffect, useState } from 'react'
import { loginRequest, getProfile } from '../api/auth'
import { TOKEN_KEY, USER_KEY } from '../api/client'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  // While we confirm the saved token is still valid, show a loading screen
  const [checking, setChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)))

  // On page refresh: ask the backend who the token belongs to
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    getProfile()
      .then((profile) => {
        setUser(profile)
        localStorage.setItem(USER_KEY, JSON.stringify(profile))
      })
      .catch(() => {
        // A 401 is handled in api/client.js. For network errors we keep the saved user.
      })
      .finally(() => setChecking(false))
  }, [])

  async function login(username, password) {
    const data = await loginRequest(username, password)
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setUser(data.user)
    // The login response is short; the profile endpoint has name and email too
    try {
      const profile = await getProfile()
      localStorage.setItem(USER_KEY, JSON.stringify(profile))
      setUser(profile)
    } catch {
      /* keep the basic user from login */
    }
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }

  const value = { user, checking, login, logout, isAdmin: user?.role === 'ADMIN' }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
