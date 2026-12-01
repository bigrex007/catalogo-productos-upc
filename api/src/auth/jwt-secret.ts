import { UnauthorizedException } from '@nestjs/common';

/** Header in which the Front sends its JWT_SECRET on every request (brief, section 7). */
export const JWT_SECRET_HEADER = 'x-jwt-secret';

/** The brief requires HMAC-SHA256; restricting verification to it also blocks "alg: none". */
export const JWT_ALGORITHM = 'HS256' as const;

/**
 * Reads the secret the Front sent. The API signs and verifies tokens with the secret
 * it receives, as the brief requires (risks R1/R2 in docs/KNOWN_RISKS.md).
 */
export function requireJwtSecret(value: string | string[] | undefined): string {
  const secret = Array.isArray(value) ? value[0] : value;
  if (!secret) {
    throw new UnauthorizedException('Missing X-Jwt-Secret header');
  }
  return secret;
}
