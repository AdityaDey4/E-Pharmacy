import { FormField } from '@/components/FormField'
import { Notice } from '@/components/Notice'
import { Button } from '@/components/ui/button'
import type { Address } from '@/features/profile/types'
import { useForm } from '@/hooks/useForm'
import { api } from '@/lib/api'
import { PHONE, PHONE_MESSAGE, PIN_CODE } from '@/lib/validation'

interface Props {
  /** Leave out to add a new address. */
  address?: Address
  onSaved: () => Promise<void>
  onCancel: () => void
}

export function AddressForm({ address, onSaved, onCancel }: Props) {
  const form = useForm({
    initial: {
      recipientName: address?.recipientName ?? '',
      phone: address?.phone ?? '',
      line1: address?.line1 ?? '',
      line2: address?.line2 ?? '',
      city: address?.city ?? '',
      state: address?.state ?? '',
      postalCode: address?.postalCode ?? '',
      isDefault: false as boolean,
    },
    validate: (v) => ({
      recipientName: v.recipientName.trim().length >= 2 ? undefined : 'Enter the recipient name',
      phone: PHONE.test(v.phone) ? undefined : PHONE_MESSAGE,
      line1: v.line1.trim().length >= 3 ? undefined : 'Enter the street address',
      city: v.city.trim().length >= 2 ? undefined : 'Enter the city',
      state: v.state.trim().length >= 2 ? undefined : 'Enter the state',
      postalCode: PIN_CODE.test(v.postalCode) ? undefined : 'Enter a 6-digit PIN code',
    }),
    submit: async ({ isDefault, line2, ...fields }) => {
      if (address) {
        await api.patch(`/addresses/${address.id}`, { ...fields, line2: line2 || null })
      } else {
        await api.post('/addresses', { ...fields, line2: line2 || undefined, isDefault })
      }
      await onSaved()
    },
  })

  const field = (
    name: Exclude<keyof typeof form.values, 'isDefault'>,
    label: string,
    autoComplete: string,
  ) => ({
    name,
    label,
    autoComplete,
    value: form.values[name],
    error: form.errors[name],
    onValueChange: (value: string) => form.set(name, value),
  })

  const title = address ? 'Edit address' : 'New address'

  return (
    <form
      noValidate
      onSubmit={form.onSubmit}
      aria-label={title}
      className="space-y-4 rounded-xl border bg-card p-4"
    >
      <h3 className="text-lg font-semibold">{title}</h3>
      {form.formError && <Notice tone="error">{form.formError}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField {...field('recipientName', 'Recipient name', 'name')} autoFocus />
        <FormField {...field('phone', 'Phone', 'tel')} type="tel" />
        <div className="sm:col-span-2">
          <FormField {...field('line1', 'Street address', 'address-line1')} />
        </div>
        <div className="sm:col-span-2">
          <FormField {...field('line2', 'Flat, floor or landmark (optional)', 'address-line2')} />
        </div>
        <FormField {...field('city', 'City', 'address-level2')} />
        <FormField {...field('state', 'State', 'address-level1')} />
        <FormField {...field('postalCode', 'PIN code', 'postal-code')} inputMode="numeric" />
      </div>
      {!address && (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={form.values.isDefault}
            onChange={(event) => form.set('isDefault', event.target.checked)}
          />
          Use as my default address
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={form.submitting}>
          {form.submitting ? 'Saving…' : 'Save address'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
