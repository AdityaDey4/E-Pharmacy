import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsSecureText } from '../../../common/decorators/is-secure-text.decorator';

const normaliseEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class LoginDTO {
  @ApiProperty({ example: 'asha@example.com' })
  @Transform(normaliseEmail)
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(254, { message: 'Email is too long' })
  email!: string;

  @ApiProperty({ format: 'password' })
  @IsString({ message: 'Password is required' })
  @IsNotEmpty({ message: 'Password is required' })
  @MaxLength(128, { message: 'Password is too long' })
  password!: string;
}

export class RegisterDTO {
  @ApiProperty({ example: 'Asha Rao' })
  @IsString({ message: 'Name is required' })
  @IsSecureText()
  @MinLength(2, { message: 'Name needs at least 2 characters' })
  @MaxLength(100, { message: 'Name is too long' })
  name!: string;

  @ApiProperty({ example: 'asha@example.com' })
  @Transform(normaliseEmail)
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(254, { message: 'Email is too long' })
  email!: string;

  @ApiProperty({ format: 'password', minLength: 8 })
  @IsString({ message: 'Password is required' })
  @MinLength(8, { message: 'Password needs at least 8 characters' })
  @MaxLength(128, { message: 'Password is too long' })
  password!: string;

  @ApiPropertyOptional({ example: '+919800000000' })
  @IsOptional()
  @Matches(/^\+?[0-9]{7,15}$/, { message: 'Enter a valid phone number' })
  phone?: string;
}
