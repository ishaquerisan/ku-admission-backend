import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CookieOptions, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/password.dto';
import {
  Public,
  RequirePermissions,
  ResponseMessage,
} from '../../common/decorators/metadata.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
  RequestWithContext,
} from '../../common/decorators/current-user.decorator';
import {
  PERMISSIONS,
  REFRESH_TOKEN_COOKIE_NAME,
} from '../../common/constants/permissions.constant';
import { extractRequestMeta } from '../../common/utils/security.util';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Logged in successfully')
  async login(
    @Body() dto: LoginDto,
    @Req() req: RequestWithContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, extractRequestMeta(req));
    this.setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Session refreshed successfully')
  async refresh(
    @Req() req: RequestWithContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawRefreshToken = this.readRefreshCookie(req);
    const result = await this.authService.refresh(
      rawRefreshToken,
      extractRequestMeta(req),
    );
    this.setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Logged out successfully')
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawRefreshToken = this.readRefreshCookie(req);
    await this.authService.logout(rawRefreshToken, user, extractRequestMeta(req));
    this.clearRefreshCookie(res);
    return { loggedOut: true };
  }

  @ApiBearerAuth()
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('All sessions revoked successfully')
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logoutAll(user, extractRequestMeta(req));
    this.clearRefreshCookie(res);
    return { loggedOutAll: true };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Password reset request processed')
  forgotPassword(
    @Body() dto: ForgotPasswordDto,
    @Req() req: RequestWithContext,
  ) {
    return this.authService.forgotPassword(dto, extractRequestMeta(req));
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Password reset successfully')
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Req() req: RequestWithContext,
  ) {
    await this.authService.resetPassword(dto, extractRequestMeta(req));
    return { reset: true };
  }

  @ApiBearerAuth()
  @Get('me')
  @ResponseMessage('Current user profile fetched successfully')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMe(user);
  }

  @ApiBearerAuth()
  @Patch('change-password')
  @RequirePermissions(PERMISSIONS.PASSWORD_CHANGE)
  @ResponseMessage('Password changed successfully')
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() req: RequestWithContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.changePassword(user, dto, extractRequestMeta(req));
    this.clearRefreshCookie(res);
    return { changed: true };
  }

  private readRefreshCookie(req: RequestWithContext): string | undefined {
    const cookies = req.cookies as Record<string, string> | undefined;
    return cookies?.[REFRESH_TOKEN_COOKIE_NAME];
  }

  private setRefreshCookie(res: Response, token: string, expiresAt: Date): void {
    res.cookie(
      REFRESH_TOKEN_COOKIE_NAME,
      token,
      this.getRefreshCookieOptions(expiresAt),
    );
  }

  private clearRefreshCookie(res: Response): void {
    const options = this.getRefreshCookieOptions();
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, options);
  }

  private getRefreshCookieOptions(expires?: Date): CookieOptions {
    const secure = this.configService.get<boolean>('auth.cookieSecure', false);
    const sameSite = this.configService.get<'lax' | 'strict' | 'none'>(
      'auth.cookieSameSite',
      'lax',
    );
    const domain = this.configService.get<string | undefined>(
      'auth.cookieDomain',
    );

    return {
      httpOnly: true,
      secure,
      sameSite,
      path: '/api/v1/auth',
      ...(domain ? { domain } : {}),
      ...(expires ? { expires } : {}),
    };
  }
}
