import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '../../users/entities/user.entity';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  const contextFor = (
    role: UserRole | undefined,
    allowed: UserRole[] | undefined,
  ) => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(allowed);
    return {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({
        getRequest: () => ({
          user: role ? { sub: 1, username: 'u', role } : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  };

  it('lets admin perform admin-only actions', () => {
    expect(guard.canActivate(contextFor('admin', ['admin']))).toBe(true);
  });

  it('rejects manager on admin-only actions with 403', () => {
    expect(() => guard.canActivate(contextFor('manager', ['admin']))).toThrow(
      new ForbiddenException(
        'Role manager is not allowed to perform this action',
      ),
    );
  });

  it.each(['admin', 'manager'] as const)(
    'lets %s use routes without @Roles (queries)',
    (role) => {
      expect(guard.canActivate(contextFor(role, undefined))).toBe(true);
    },
  );

  it('rejects when there is no authenticated user', () => {
    expect(() => guard.canActivate(contextFor(undefined, ['admin']))).toThrow(
      ForbiddenException,
    );
  });
});
