import { isAxiosError } from 'axios'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api, type ApiErrorDetail, type ApiResponse } from '@/lib/api'

type Checks = Record<string, 'up' | 'down'>

async function fetchChecks(): Promise<Checks> {
  try {
    const { data } = await api.get<ApiResponse<Checks>>('/health')
    return data.data
  } catch (error) {
    // A 503 lists only the databases that are down.
    if (isAxiosError<ApiResponse<ApiErrorDetail[]>>(error)) {
      const down = error.response?.status === 503 && error.response.data.data
      if (down) {
        const checks: Checks = { postgres: 'up', mongodb: 'up' }
        for (const { field } of down) {
          if (field) checks[field] = 'down'
        }
        return checks
      }
    }
    throw error
  }
}

export function HealthPage() {
  const [checks, setChecks] = useState<Checks>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchChecks()
      .then((result) => {
        if (cancelled) return
        setChecks(result)
        setFailed(false)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  return (
    <main className="mx-auto max-w-md p-6">
      <Card>
        <CardHeader>
          <CardTitle>System health</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {failed && <p role="alert">The API cannot be reached.</p>}
          {!failed && !checks && <p>Checking…</p>}
          {!failed && checks && (
            <ul>
              {Object.entries(checks).map(([name, status]) => (
                <li key={name}>
                  {name}: <strong>{status}</strong>
                </li>
              ))}
            </ul>
          )}
          <Button onClick={() => setAttempt((n) => n + 1)}>Check again</Button>
        </CardContent>
      </Card>
    </main>
  )
}
