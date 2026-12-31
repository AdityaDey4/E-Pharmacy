import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL

if (!baseURL) {
  throw new Error('VITE_API_URL is not set. Copy .env.example to .env.')
}

/** Every JSON response from the backend uses this shape. */
export interface ApiResponse<T> {
  status: 'success' | 'error'
  message: string
  data: T
}

export interface ApiErrorDetail {
  field?: string
  message: string
}

/** The single HTTP client for the whole app. Cookies carry the login. */
export const api = axios.create({
  baseURL,
  timeout: 10_000,
  withCredentials: true,
})
