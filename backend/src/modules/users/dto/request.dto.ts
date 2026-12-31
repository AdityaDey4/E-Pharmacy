import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsSecureText } from '../../../common/decorators/is-secure-text.decorator';

export class UpdateProfileDTO {
  @ApiPropertyOptional({ example: 'Asha Rao' })
  // Not IsOptional: that would let null through to a required column.
  @ValidateIf((_, value) => value !== undefined)
  @IsString({ message: 'Name must be text' })
  @IsSecureText()
  @MinLength(2, { message: 'Name needs at least 2 characters' })
  @MaxLength(100, { message: 'Name is too long' })
  name?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '+919800000000',
    description: 'Send null to remove it',
  })
  @IsOptional()
  @Matches(/^\+?[0-9]{7,15}$/, { message: 'Enter a valid phone number' })
  phone?: string | null;
}
