export interface AppConfig {
  nodeEnv: string;
  port: number;
  appName: string;
  corsOrigins: string[];
  swaggerEnabled: boolean;
  database: {
    host: string;
    port: number;
    name: string;
    user: string;
    password: string;
    logging: boolean;
  };
  auth: {
    jwtAccessSecret: string;
    jwtAccessExpiresIn: string;
    jwtRefreshExpiresDays: number;
    cookieSecure: boolean;
    cookieSameSite: 'lax' | 'strict' | 'none';
    cookieDomain?: string;
    passwordResetExpiresMinutes: number;
    devLogResetTokens: boolean;
    frontendResetPasswordUrl: string;
  };
  throttle: {
    ttlMs: number;
    limit: number;
  };
}

export default (): AppConfig => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const corsRaw = process.env.CORS_ORIGINS || 'http://localhost:5173';
  const sameSiteRaw = (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase();
  const cookieSameSite: 'lax' | 'strict' | 'none' =
    sameSiteRaw === 'strict' || sameSiteRaw === 'none' ? sameSiteRaw : 'lax';

  return {
    nodeEnv,
    port: parseInt(process.env.PORT || '4000', 10),
    appName: process.env.APP_NAME || 'Kannur University FYUGP Admission Portal',
    corsOrigins: corsRaw
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    swaggerEnabled:
      process.env.SWAGGER_ENABLED !== undefined
        ? process.env.SWAGGER_ENABLED === 'true'
        : nodeEnv !== 'production',
    database: {
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT || '3306', 10),
      name: process.env.DB_NAME || 'ku_admission_portal',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      logging: process.env.DB_LOGGING === 'true',
    },
    auth: {
      jwtAccessSecret: process.env.JWT_ACCESS_SECRET || '',
      jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
      jwtRefreshExpiresDays: parseInt(process.env.JWT_REFRESH_EXPIRES_DAYS || '7', 10),
      cookieSecure:
        process.env.COOKIE_SECURE !== undefined
          ? process.env.COOKIE_SECURE === 'true'
          : nodeEnv === 'production',
      cookieSameSite,
      cookieDomain: process.env.COOKIE_DOMAIN || undefined,
      passwordResetExpiresMinutes: parseInt(
        process.env.PASSWORD_RESET_EXPIRES_MINUTES || '30',
        10,
      ),
      devLogResetTokens:
        nodeEnv !== 'production' && process.env.DEV_LOG_RESET_TOKENS === 'true',
      frontendResetPasswordUrl:
        process.env.FRONTEND_RESET_PASSWORD_URL ||
        'http://localhost:5173/reset-password',
    },
    throttle: {
      ttlMs: parseInt(process.env.THROTTLE_TTL_MS || '60000', 10),
      limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
    },
  };
};
