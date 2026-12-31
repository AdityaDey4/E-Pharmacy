import { useState } from 'react'
import { FormField } from '@/components/FormField'
import { Notice } from '@/components/Notice'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useForm } from '@/hooks/useForm'
import { api, type ApiResponse } from '@/lib/api'
import { PHONE, PHONE_MESSAGE } from '@/lib/validation'
import { useAuthStore, useUser, type User } from '@/stores/auth.store'

export function ProfileForm() {
  const user = useUser()
  const setUser = useAuthStore((s) => s.setUser)
  const [saved, setSaved] = useState(false)
  const form = useForm({
    initial: { name: user.name, phone: user.phone ?? '' },
    validate: (v) => ({
      name: v.name.trim().length >= 2 ? undefined : 'Enter your name',
      phone: !v.phone || PHONE.test(v.phone) ? undefined : PHONE_MESSAGE,
    }),
    submit: async (v) => {
      const { data } = await api.patch<ApiResponse<User>>('/users/me', {
        name: v.name,
        phone: v.phone || null,
      })
      setUser(data.data)
      setSaved(true)
    },
  })

  const change = (name: 'name' | 'phone') => (value: string) => {
    setSaved(false)
    form.set(name, value)
  }

  return (
    <Card>
      <CardContent className="space-y-4 py-2">
        <h2 className="text-xl font-semibold">Your details</h2>
        <p className="text-sm text-muted-foreground">
          Signed in as <span className="break-all">{user.email}</span>
        </p>
        {form.formError && <Notice tone="error">{form.formError}</Notice>}
        {saved && <Notice tone="success">Profile saved</Notice>}
        <form noValidate onSubmit={form.onSubmit} className="space-y-4">
          <FormField
            name="name"
            label="Full name"
            autoComplete="name"
            value={form.values.name}
            error={form.errors.name}
            onValueChange={change('name')}
          />
          <FormField
            name="phone"
            label="Phone (optional)"
            type="tel"
            autoComplete="tel"
            value={form.values.phone}
            error={form.errors.phone}
            onValueChange={change('phone')}
          />
          <Button type="submit" disabled={form.submitting}>
            {form.submitting ? 'Saving…' : 'Save details'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
