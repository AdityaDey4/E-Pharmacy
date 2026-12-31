import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useTitle } from '@/hooks/useTitle'

export function NotFoundPage() {
  useTitle('Page not found')
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Button asChild>
        <Link to="/">Go to the home page</Link>
      </Button>
    </div>
  )
}
