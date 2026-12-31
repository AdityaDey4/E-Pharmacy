import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL

if (!baseURL) {
  throw new Error('VITE_API_URL is not set. Copy .env.example to .env.')
}

/** The single HTTP client for the whole app. */
export const api = axios.create({ baseURL, timeout: 10_000 })
