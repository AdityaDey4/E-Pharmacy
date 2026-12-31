import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { ForbiddenPage } from '@/pages/ForbiddenPage'
import { useAuthStore, type User } from '@/stores/auth.store'

// These guards only shape the interface. The API enforces access by itself.

function SessionPending({ failed, retry }: { failed: boolean; retry: () => void }) {
  if (!failed) return <p role="status">Loading…</p>
  return (
    <div role="alert" className="space-y-3">
      <p>Cannot reach the server.</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  )
}

export function RequireAuth({ role }: { role?: User['role'] }) {
  const state = useAuthStore((s) => s.auth)
  const retry = useAuthStore((s) => s.restore)
  const location = useLocation()
  const [hadUser, setHadUser] = useState(false)
  if (state.status === 'user' && !hadUser) setHadUser(true)

  if (state.status === 'loading' || state.status === 'error') {
    return <SessionPending failed={state.status === 'error'} retry={() => void retry()} />
  }
  if (state.status === 'guest') {
    // After logging out, the next person must not be sent to this page. An
    // expired session is different: the same person is coming back.
    const loggedOut = hadUser && !state.expired
    const from = loggedOut ? undefined : location.pathname
    return <Navigate to="/login" replace state={{ from }} />
  }
  if (role && state.user.role !== role) return <ForbiddenPage />
  return <Outlet />
}

/** Login and register: signed-in users are sent on to where they were going. */
export function GuestOnly() {
  const state = useAuthStore((s) => s.auth)
  const retry = useAuthStore((s) => s.restore)
  const location = useLocation()

  if (state.status === 'loading' || state.status === 'error') {
    return <SessionPending failed={state.status === 'error'} retry={() => void retry()} />
  }
  if (state.status === 'user') {
    const from = (location.state as { from?: string } | null)?.from
    const home = state.user.role === 'ADMIN' ? '/admin' : '/'
    return <Navigate to={from ?? home} replace />
  }
  return <Outlet />
}
