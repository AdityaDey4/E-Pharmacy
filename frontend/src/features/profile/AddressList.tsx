import { useEffect, useState } from 'react'
import { Notice } from '@/components/Notice'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { AddressForm } from '@/features/profile/AddressForm'
import { readError } from '@/lib/errors'
import { useAddressStore } from '@/stores/address.store'

export function AddressList() {
  const addresses = useAddressStore((s) => s.addresses)
  const loadError = useAddressStore((s) => s.error)
  const load = useAddressStore((s) => s.load)
  const setDefault = useAddressStore((s) => s.setDefault)
  const remove = useAddressStore((s) => s.remove)

  // What is open or in progress matters only to this screen, so it stays here.
  const [actionError, setActionError] = useState('')
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [busy, setBusy] = useState(false)
  const error = actionError || loadError

  useEffect(() => {
    void load()
  }, [load])

  async function change(request: () => Promise<unknown>, done: string) {
    setBusy(true)
    setMessage('')
    setActionError('')
    try {
      await request()
      setMessage(done)
    } catch (failure) {
      setActionError(readError(failure).message)
    } finally {
      setBusy(false)
    }
  }

  async function saved() {
    await load()
    setEditing(null)
    setMessage('Address saved')
  }

  function open(id: string) {
    setMessage('')
    setEditing(id)
  }

  return (
    <section aria-labelledby="addresses-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="addresses-title" className="text-xl font-semibold">
          Delivery addresses
        </h2>
        {editing !== 'new' && addresses && (
          <Button onClick={() => open('new')}>Add address</Button>
        )}
      </div>

      {error && (
        <div className="space-y-2">
          <Notice tone="error">{error}</Notice>
          <Button variant="outline" onClick={() => {
              setActionError('')
              void load()
            }}>
            Try again
          </Button>
        </div>
      )}
      {message && <Notice tone="success">{message}</Notice>}

      {editing === 'new' && <AddressForm onSaved={saved} onCancel={() => setEditing(null)} />}

      {!addresses && !error && (
        <div role="status" className="h-32 animate-pulse rounded-xl border bg-card">
          <span className="sr-only">Loading addresses</span>
        </div>
      )}
      {addresses?.length === 0 && editing !== 'new' && (
        <p className="rounded-xl border bg-card p-4 text-muted-foreground">
          No addresses yet. Add one to use at checkout.
        </p>
      )}

      <ul className="space-y-3">
        {addresses?.map((address) =>
          editing === address.id ? (
            <li key={address.id}>
              <AddressForm address={address} onSaved={saved} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={address.id} className="space-y-3 rounded-xl border bg-card p-4">
              <div className="break-words">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {address.recipientName}
                  {address.isDefault && (
                    <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-brand-foreground">
                      Default
                    </span>
                  )}
                </p>
                <address className="text-sm not-italic">
                  {address.line1}
                  {address.line2 && `, ${address.line2}`}
                  <br />
                  {address.city}, {address.state} <span className="tabular-nums">{address.postalCode}</span>
                  <br />
                  <span className="tabular-nums">{address.phone}</span>
                </address>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy} onClick={() => open(address.id)}>
                  Edit
                </Button>
                {!address.isDefault && (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void change(
                        () => setDefault(address.id),
                        'Default address updated',
                      )
                    }
                  >
                    Set as default
                  </Button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" className="text-destructive" disabled={busy}>
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this address?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {address.line1}, {address.city}. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep it</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={() =>
                          void change(
                            () => remove(address.id),
                            'Address deleted',
                          )
                        }
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          ),
        )}
      </ul>
    </section>
  )
}
