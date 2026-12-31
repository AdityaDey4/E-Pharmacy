import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md">
      <Card>
        <CardContent className="space-y-5 py-2">
          <h1 className="text-2xl font-bold">{title}</h1>
          {children}
        </CardContent>
      </Card>
    </div>
  )
}
