import { Link, useLocation } from 'react-router'
import { AuthCard } from '@/components/AuthCard'
import { FormField } from '@/components/FormField'
import { Notice } from '@/components/Notice'
import { Button } from '@/components/ui/button'
import { useForm } from '@/hooks/useForm'
import { useTitle } from '@/hooks/useTitle'
import { EMAIL } from '@/lib/validation'
import { useAuthStore } from '@/stores/auth.store'

export function LoginPage() {
  useTitle('Log in')
  const state = useAuthStore((s) => s.auth)
  const login = useAuthStore((s) => s.login)
  const location = useLocation()
  const form = useForm({
    initial: { email: '', password: '' },
    validate: (v) => ({
      email: EMAIL.test(v.email.trim()) ? undefined : 'Enter a valid email address',
      password: v.password ? undefined : 'Enter your password',
    }),
    submit: (v) => login(v.email.trim(), v.password),
  })

  return (
    <AuthCard title="Log in">
      {state.status === 'guest' && state.expired && (
        <Notice tone="error">Your session ended. Please log in again.</Notice>
      )}
      {form.formError && <Notice tone="error">{form.formError}</Notice>}

      <form noValidate onSubmit={form.onSubmit} className="space-y-4">
        <FormField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.values.email}
          error={form.errors.email}
          onValueChange={(v) => form.set('email', v)}
        />
        <FormField
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={form.values.password}
          error={form.errors.password}
          onValueChange={(v) => form.set('password', v)}
        />
        <Button type="submit" className="w-full" disabled={form.submitting}>
          {form.submitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>

      <p className="text-sm">
        New here?{' '}
        <Link className="font-semibold text-primary underline" to="/register" state={location.state}>
          Create an account
        </Link>
      </p>
    </AuthCard>
  )
}
