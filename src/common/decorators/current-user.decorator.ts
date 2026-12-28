import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export interface AuthenticatedUser {
  id: number;
  publicId: string;
  fullName: string;
  email: string | null;
  mobile: string | null;
  roles: string[];
  permissions: string[];
}

export interface RequestWithContext extends Request {
  user?: AuthenticatedUser;
  requestId?: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest<RequestWithContext>();
    if (!request.user) {
      throw new Error('Authenticated user missing from request context');
    }
    return request.user;
  },
);
