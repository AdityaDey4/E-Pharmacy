import { Link, useLocation, useNavigate } from 'react-router'
import { AuthCard } from '@/components/AuthCard'
import { FormField } from '@/components/FormField'
import { Notice } from '@/components/Notice'
import { Button } from '@/components/ui/button'
import { useForm } from '@/hooks/useForm'
import { useTitle } from '@/hooks/useTitle'
import { api } from '@/lib/api'
import { EMAIL, PHONE, PHONE_MESSAGE } from '@/lib/validation'
import { useAuthStore } from '@/stores/auth.store'

export function RegisterPage() {
  useTitle('Create account')
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()
  const location = useLocation()
  const form = useForm({
    initial: { name: '', email: '', phone: '', password: '' },
    validate: (v) => ({
      name: v.name.trim().length >= 2 ? undefined : 'Enter your name',
      email: EMAIL.test(v.email.trim()) ? undefined : 'Enter a valid email address',
      phone: !v.phone || PHONE.test(v.phone) ? undefined : PHONE_MESSAGE,
      password: v.password.length >= 8 ? undefined : 'Use at least 8 characters',
    }),
    submit: async (v) => {
      const email = v.email.trim()
      await api.post('/auth/register', {
        name: v.name,
        email,
        password: v.password,
        phone: v.phone || undefined,
      })
      // The account exists now. If signing in fails, the login page can retry.
      await login(email, v.password).catch(() => navigate('/login', { state: location.state }))
    },
  })

  return (
    <AuthCard title="Create account">
      {form.formError && <Notice tone="error">{form.formError}</Notice>}

      <form noValidate onSubmit={form.onSubmit} className="space-y-4">
        <FormField
          name="name"
          label="Full name"
          autoComplete="name"
          value={form.values.name}
          error={form.errors.name}
          onValueChange={(v) => form.set('name', v)}
        />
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
          name="phone"
          label="Phone (optional)"
          type="tel"
          autoComplete="tel"
          value={form.values.phone}
          error={form.errors.phone}
          onValueChange={(v) => form.set('phone', v)}
        />
        <FormField
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          value={form.values.password}
          error={form.errors.password}
          onValueChange={(v) => form.set('password', v)}
        />
        <Button type="submit" className="w-full" disabled={form.submitting}>
          {form.submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="text-sm">
        Already registered?{' '}
        <Link className="font-semibold text-primary underline" to="/login" state={location.state}>
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}
