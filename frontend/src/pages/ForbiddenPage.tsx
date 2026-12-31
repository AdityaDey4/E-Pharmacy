import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useTitle } from '@/hooks/useTitle'

export function ForbiddenPage() {
  useTitle('No access')
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">You do not have access to this page</h1>
      <Button asChild>
        <Link to="/">Go to the home page</Link>
      </Button>
    </div>
  )
}
