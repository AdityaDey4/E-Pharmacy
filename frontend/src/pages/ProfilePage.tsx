import { AddressList } from '@/features/profile/AddressList'
import { ProfileForm } from '@/features/profile/ProfileForm'
import { useTitle } from '@/hooks/useTitle'
import { useUser } from '@/stores/auth.store'

export function ProfilePage() {
  useTitle('Profile')
  const user = useUser()

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold">Profile</h1>
      <ProfileForm />
      {/* Addresses belong to customers; the API refuses them for admins. */}
      {user.role === 'CUSTOMER' && <AddressList />}
    </div>
  )
}
