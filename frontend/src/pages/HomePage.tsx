import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useTitle } from '@/hooks/useTitle'
import { useAuthStore } from '@/stores/auth.store'

// Search, categories and featured products replace this in Phase 2.
export function HomePage() {
  useTitle('Home')
  const state = useAuthStore((s) => s.auth)

  return (
    <div className="mx-auto max-w-2xl space-y-4 py-8">
      <h1 className="text-3xl font-bold">
        {state.status === 'user' ? `Hello, ${state.user.name}` : 'Your pharmacy, online'}
      </h1>
      <p>Our product catalogue is on its way. You can set up your account now.</p>
      {state.status === 'guest' && (
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/register">Create account</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/login">Log in</Link>
          </Button>
        </div>
      )}
      {state.status === 'user' && (
        <Button asChild>
          <Link to="/profile">Manage your profile</Link>
        </Button>
      )}
    </div>
  )
}
