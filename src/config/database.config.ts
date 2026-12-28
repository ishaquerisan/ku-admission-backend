import { ConfigService } from '@nestjs/config';
import { SequelizeModuleOptions } from '@nestjs/sequelize';
import { ALL_MODELS } from '../database/models';

export const createDatabaseConfig = (
  configService: ConfigService,
): SequelizeModuleOptions => ({
  dialect: 'mysql',
  host: configService.get<string>('database.host', '127.0.0.1'),
  port: configService.get<number>('database.port', 3306),
  username: configService.get<string>('database.user', 'root'),
  password: configService.get<string>('database.password', ''),
  database: configService.get<string>('database.name', 'ku_admission_portal'),
  models: ALL_MODELS,
  autoLoadModels: false,
  synchronize: false,
  timezone: '+00:00',
  logging: configService.get<boolean>('database.logging', false)
    ? (sql: string) => console.debug(sql)
    : false,
  define: {
    underscored: true,
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});
