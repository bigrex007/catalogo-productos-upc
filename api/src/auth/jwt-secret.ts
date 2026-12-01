import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';

/** Header in which the Front sends the JWT secret on every request (brief, section 7). */
export const JWT_SECRET_HEADER = 'x-jwt-secret';

/** The brief requires HMAC-SHA256; restricting verification to it also blocks "alg: none". */
export const JWT_ALGORITHM = 'HS256' as const;

const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * Checks the X-Jwt-Secret header against the API's own JWT_SECRET (fix for risk R1 in
 * docs/KNOWN_RISKS.md). The Front still sends the secret on every request, as the brief
 * requires, but the API no longer trusts whatever value arrives: a token signed with a
 * secret chosen by the caller can no longer be used. Tokens are signed and verified
 * with the configured secret, which by construction equals the one the Front sent.
 */
@Injectable()
export class JwtSecretValidator {
  private readonly secret: string;
  private readonly expectedDigest: Buffer;

  constructor(config: ConfigService) {
    this.secret = config.getOrThrow<string>('JWT_SECRET');
    this.expectedDigest = digest(this.secret);
  }

  /** Returns the secret to sign/verify with, or throws 401. */
  validate(header: string | string[] | undefined): string {
    const received = Array.isArray(header) ? header[0] : header;
    if (!received) {
      throw new UnauthorizedException('Missing X-Jwt-Secret header');
    }
    // Compare fixed-length digests in constant time, so the response time does not
    // reveal how much of the secret was right.
    if (!timingSafeEqual(digest(received), this.expectedDigest)) {
      throw new UnauthorizedException('Invalid X-Jwt-Secret header');
    }
    return this.secret;
  }
}
