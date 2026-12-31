import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Opens a route to visitors. Every other route needs a login. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
