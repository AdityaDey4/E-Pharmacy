import { Cross } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Notice } from '@/components/Notice'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth.store'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-muted ${
    isActive ? 'text-brand underline underline-offset-8' : ''
  }`

export function AppLayout() {
  const state = useAuthStore((s) => s.auth)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [failed, setFailed] = useState(false)
  const main = useRef<HTMLElement>(null)
  const previous = useRef(pathname)

  // Screen reader and keyboard users start at the content of each new page.
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    main.current?.focus()
  }, [pathname])

  async function onLogout() {
    setFailed(false)
    try {
      await logout()
      await navigate('/login', { replace: true })
    } catch {
      setFailed(true)
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:p-3"
      >
        Skip to content
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link to="/" className="flex min-h-11 items-center gap-2 font-heading text-lg font-bold text-brand">
            <Cross className="size-5" />
            e-Pharmacy
          </Link>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
            {state.status === 'guest' && (
              <>
                <NavLink to="/login" className={linkClass}>
                  Log in
                </NavLink>
                <NavLink to="/register" className={linkClass}>
                  Register
                </NavLink>
              </>
            )}
            {state.status === 'user' && (
              <>
                {state.user.role === 'ADMIN' && (
                  <NavLink to="/admin" className={linkClass}>
                    Admin
                  </NavLink>
                )}
                <NavLink to="/profile" className={linkClass}>
                  Profile
                </NavLink>
                <Button variant="ghost" onClick={() => void onLogout()}>
                  Log out
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>
      <main
        id="content"
        ref={main}
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 outline-none"
      >
        {failed && <Notice tone="error">Could not log out. Please try again.</Notice>}
        <Outlet />
      </main>
    </div>
  )
}
