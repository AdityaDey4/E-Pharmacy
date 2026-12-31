import { create } from 'zustand'
import type { Address } from '@/features/profile/types'
import { api, type ApiResponse } from '@/lib/api'
import { readError } from '@/lib/errors'
import { useAuthStore } from '@/stores/auth.store'

interface AddressStore {
  /** Undefined until the first successful load. */
  addresses?: Address[]
  error: string
  load: () => Promise<void>
  setDefault: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
}

const empty = { addresses: undefined, error: '' }

// Raised when the user changes, so that a late reply is thrown away.
let session = 0

export const useAddressStore = create<AddressStore>()((set, get) => ({
  ...empty,

  load: async () => {
    const startedIn = session
    try {
      // A customer can have at most 20, so one page holds them all.
      const { data } = await api.get<ApiResponse<{ items: Address[] }>>('/addresses?limit=100')
      if (startedIn === session) set({ addresses: data.data.items, error: '' })
    } catch (failure) {
      if (startedIn === session) set({ error: readError(failure).message })
    }
  },

  setDefault: async (id) => {
    await api.patch(`/addresses/${id}/default`)
    await get().load()
  },

  remove: async (id) => {
    await api.delete(`/addresses/${id}`)
    await get().load()
  },
}))

// One person's addresses must never be shown to the next.
const userId = () => {
  const { auth } = useAuthStore.getState()
  return auth.status === 'user' ? auth.user.id : null
}
let owner = userId()

useAuthStore.subscribe(() => {
  if (userId() === owner) return
  owner = userId()
  session += 1
  useAddressStore.setState(empty)
})
