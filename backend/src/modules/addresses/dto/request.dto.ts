import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsSecureText } from '../../../common/decorators/is-secure-text.decorator';

export class AddressFieldsDTO {
  @ApiProperty({ example: 'Asha Rao' })
  @IsString({ message: 'Recipient name is required' })
  @IsSecureText()
  @MinLength(2, { message: 'Recipient name needs at least 2 characters' })
  @MaxLength(100, { message: 'Recipient name is too long' })
  recipientName!: string;

  @ApiProperty({ example: '+919800000000' })
  @Matches(/^\+?[0-9]{7,15}$/, { message: 'Enter a valid phone number' })
  phone!: string;

  @ApiProperty({ example: '12 Park Street' })
  @IsString({ message: 'Address line 1 is required' })
  @IsSecureText()
  @MinLength(3, { message: 'Address line 1 is too short' })
  @MaxLength(200, { message: 'Address line 1 is too long' })
  line1!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Flat 4B' })
  @IsOptional()
  @IsString({ message: 'Address line 2 must be text' })
  @IsSecureText()
  @MaxLength(200, { message: 'Address line 2 is too long' })
  line2?: string | null;

  @ApiProperty({ example: 'Kolkata' })
  @IsString({ message: 'City is required' })
  @IsSecureText()
  @MinLength(2, { message: 'City is too short' })
  @MaxLength(100, { message: 'City is too long' })
  city!: string;

  @ApiProperty({ example: 'West Bengal' })
  @IsString({ message: 'State is required' })
  @IsSecureText()
  @MinLength(2, { message: 'State is too short' })
  @MaxLength(100, { message: 'State is too long' })
  state!: string;

  @ApiProperty({ example: '700001' })
  @Matches(/^[1-9][0-9]{5}$/, { message: 'Enter a 6-digit PIN code' })
  postalCode!: string;
}

export class CreateAddressDTO extends AddressFieldsDTO {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean({ message: 'isDefault must be true or false' })
  isDefault?: boolean;
}

// skipNullProperties: false stops null from slipping into required columns.
// The default is changed only through PATCH /addresses/:id/default.
export class UpdateAddressDTO extends PartialType(AddressFieldsDTO, {
  skipNullProperties: false,
}) {}
