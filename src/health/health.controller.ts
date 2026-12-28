import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Sequelize } from 'sequelize-typescript';
import { Public, ResponseMessage } from '../common/decorators/metadata.decorators';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly sequelize: Sequelize) {}

  @Public()
  @Get()
  @ResponseMessage('Service health status')
  async check() {
    let database: 'up' | 'down' = 'up';
    try {
      await this.sequelize.authenticate();
    } catch {
      database = 'down';
    }

    return {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
