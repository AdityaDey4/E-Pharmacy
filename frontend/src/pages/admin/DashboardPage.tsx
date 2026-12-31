import { useTitle } from '@/hooks/useTitle'

export function DashboardPage() {
  useTitle('Admin dashboard')
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="rounded-xl border bg-card p-4 text-muted-foreground">
        There are no figures to show yet. They arrive once products and orders exist.
      </p>
    </div>
  )
}
