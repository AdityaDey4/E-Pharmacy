import type { Address } from '../../../generated/prisma/client';
import type { AddressDTO } from '../dto/response.dto';

export const mapAddressToDTO = (address: Address): AddressDTO => ({
  id: address.id,
  recipientName: address.recipientName,
  phone: address.phone,
  line1: address.line1,
  line2: address.line2,
  city: address.city,
  state: address.state,
  postalCode: address.postalCode,
  isDefault: address.isDefault,
});
