import { ApiProperty } from '@nestjs/swagger';
import type { PagedData } from '../../../utils/pagination';
import type { AppResponseWrapperDTO } from '../../../utils/response';

export class AddressDTO {
  @ApiProperty({ format: 'uuid' })
  id!: string;
  @ApiProperty()
  recipientName!: string;
  @ApiProperty()
  phone!: string;
  @ApiProperty()
  line1!: string;
  @ApiProperty({ type: String, nullable: true })
  line2!: string | null;
  @ApiProperty()
  city!: string;
  @ApiProperty()
  state!: string;
  @ApiProperty()
  postalCode!: string;
  @ApiProperty()
  isDefault!: boolean;
}

export type AddressResponseDTO = AppResponseWrapperDTO<AddressDTO>;
export type AddressListResponseDTO = AppResponseWrapperDTO<
  PagedData<AddressDTO>
>;
export type AddressDeletedResponseDTO = AppResponseWrapperDTO<null>;
