import axios from 'axios'

// Base URL of the Django API (see .env.example to change it)
export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8003/api'

// Keys used to store the login in the browser's localStorage
export const TOKEN_KEY = 'crb_token'
export const USER_KEY = 'crb_user'

const client = axios.create({ baseURL: API_URL })

// Before every request: attach "Authorization: Token <key>" (what DRF TokenAuthentication expects).
// Login and register pass { skipAuth: true } because DRF rejects a stale token even on public endpoints.
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token && !config.skipAuth) {
    config.headers.Authorization = `Token ${token}`
  }
  return config
})

// After every response: a 401 means the token is missing/invalid, so send the user back to login.
// 400, 403 and 5xx errors are handled by each page using parseError() in utils/format.js.
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.skipAuth) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default client
