export interface Address {
  id: string
  recipientName: string
  phone: string
  line1: string
  line2: string | null
  city: string
  state: string
  postalCode: string
  isDefault: boolean
}
