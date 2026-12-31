import { isAxiosError } from 'axios'
import { create } from 'zustand'
import { api, type ApiResponse } from '@/lib/api'

export interface User {
  id: string
  name: string
  email: string
  phone: string | null
  role: 'CUSTOMER' | 'ADMIN'
}

export type AuthState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'guest'; expired: boolean }
  | { status: 'user'; user: User }

interface AuthStore {
  auth: AuthState
  /** Asks the API who is signed in: the cookie is not readable here. */
  restore: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User) => void
}

export const useAuthStore = create<AuthStore>()((set) => ({
  auth: { status: 'loading' },

  restore: async () => {
    set({ auth: { status: 'loading' } })
    try {
      const { data } = await api.get<ApiResponse<User>>('/users/me')
      set({ auth: { status: 'user', user: data.data } })
    } catch (error) {
      const signedOut = isAxiosError(error) && error.response?.status === 401
      set({ auth: signedOut ? { status: 'guest', expired: false } : { status: 'error' } })
    }
  },

  login: async (email, password) => {
    const { data } = await api.post<ApiResponse<User>>('/auth/login', { email, password })
    set({ auth: { status: 'user', user: data.data } })
  },

  logout: async () => {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      // Already signed out is fine. Anything else means the cookie still exists.
      if (!isAxiosError(error) || error.response?.status !== 401) throw error
    }
    set({ auth: { status: 'guest', expired: false } })
  },

  setUser: (user) => set({ auth: { status: 'user', user } }),
}))

/** For screens behind a login guard, where a user is certain to exist. */
export function useUser() {
  const user = useAuthStore((s) => (s.auth.status === 'user' ? s.auth.user : null))
  if (!user) throw new Error('No signed-in user')
  return user
}

// A 401 on any request means a signed-in session has ended.
api.interceptors.response.use(undefined, (error: unknown) => {
  const signedIn = useAuthStore.getState().auth.status === 'user'
  if (signedIn && isAxiosError(error) && error.response?.status === 401) {
    useAuthStore.setState({ auth: { status: 'guest', expired: true } })
  }
  return Promise.reject(error)
})
