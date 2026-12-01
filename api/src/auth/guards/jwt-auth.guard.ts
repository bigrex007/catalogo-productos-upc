import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { USER_ROLES } from '../../users/entities/user.entity';
import type { JwtPayload } from '../auth.service';
import type { AuthenticatedRequest } from '../authenticated-request';
import {
  JWT_ALGORITHM,
  JWT_SECRET_HEADER,
  JwtSecretValidator,
} from '../jwt-secret';

/** Methods that carry the token in the body (create, edit, delete), per the brief. */
const BODY_TOKEN_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Rejects with 401 any request without a valid token.
 * - GET requests send it as `Authorization: Bearer <token>`. That includes
 *   GET /products/:id/delete: a browser GET cannot carry a body.
 * - POST/PUT/PATCH send it in the body as `token`, next to the product fields.
 * X-Jwt-Secret must match the API's JWT_SECRET (fix for R1); the token is then verified
 * with that secret, HS256 only.
 * The body `token` is not declared in any DTO: the global ValidationPipe strips it after
 * this guard runs, so it never reaches services or the database (plan change, unit 13).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly jwtSecret: JwtSecretValidator,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const secret = this.jwtSecret.validate(request.headers[JWT_SECRET_HEADER]);
    const token = this.extractToken(request);

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, {
        secret,
        algorithms: [JWT_ALGORITHM],
      });
    } catch {
      throw new UnauthorizedException('Invalid token');
    }

    if (
      typeof payload.username !== 'string' ||
      !USER_ROLES.includes(payload.role)
    ) {
      throw new UnauthorizedException('Invalid token');
    }

    request.user = payload;
    return true;
  }

  private extractToken(request: Request): string {
    if (BODY_TOKEN_METHODS.has(request.method)) {
      const body = request.body as { token?: unknown } | undefined;
      if (typeof body?.token === 'string' && body.token !== '') {
        return body.token;
      }
      throw new UnauthorizedException(
        'Missing token: send it in the request body as "token"',
      );
    }

    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme === 'Bearer' && token) {
      return token;
    }
    throw new UnauthorizedException(
      'Missing token: send it as "Authorization: Bearer <token>"',
    );
  }
}
