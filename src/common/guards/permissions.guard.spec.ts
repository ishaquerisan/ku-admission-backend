import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';

describe('PermissionsGuard', () => {
  let reflector: Reflector;
  let guard: PermissionsGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new PermissionsGuard(reflector);
  });

  const createMockContext = (permissions?: string[]): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: permissions ? { permissions } : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  it('allows access when no permissions are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(createMockContext([]))).toBe(true);
  });

  it('allows access when user has all required permissions', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['users.read', 'users.create']);
    expect(
      guard.canActivate(createMockContext(['users.read', 'users.create', 'roles.read'])),
    ).toBe(true);
  });

  it('throws ForbiddenException when user lacks a required permission', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['users.read', 'users.create']);
    expect(() =>
      guard.canActivate(createMockContext(['users.read'])),
    ).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when request has no user', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['users.read']);
    expect(() => guard.canActivate(createMockContext(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
