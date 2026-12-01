import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '../../users/entities/user.entity';
import type { AuthenticatedRequest } from '../authenticated-request';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Enforces @Roles(...) in the API, not only in the Front (HU-04): a manager trying to
 * create, edit or delete gets 403. Must run after JwtAuthGuard, which sets request.user,
 * so an unauthenticated request gets 401 before any 403.
 * Routes without @Roles are open to every authenticated role.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!allowed || allowed.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user || !allowed.includes(user.role)) {
      throw new ForbiddenException(
        `Role ${user?.role ?? 'unknown'} is not allowed to perform this action`,
      );
    }
    return true;
  }
}
