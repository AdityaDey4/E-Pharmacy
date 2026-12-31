import type { CookieOptions } from 'express';

export const ACCESS_TOKEN_COOKIE = 'access_token';

/** Used to set and to clear the cookie: browsers need both to match. */
export const accessCookieOptions = (production: boolean): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: production,
  path: '/',
});
