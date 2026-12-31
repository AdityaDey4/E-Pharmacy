import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';

/**
 * Trims free text and rejects markup and control characters.
 * This is a second layer only: queries are parameterised and output is escaped.
 */
export function IsSecureText() {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
    Matches(/^[^<>\p{Cc}]*$/u, {
      message: '$property contains characters that are not allowed',
    }),
  );
}
