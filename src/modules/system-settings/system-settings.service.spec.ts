import { ForbiddenException } from '@nestjs/common';
import { SystemSettingsService } from './system-settings.service';
import { SettingValueType } from './models/system-setting.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('SystemSettingsService', () => {
  const universityAdmin: AuthenticatedUser = {
    id: 2,
    publicId: 'uni-admin',
    fullName: 'University Admin',
    email: 'uni@kannuruniversity.ac.in',
    mobile: null,
    roles: ['UNIVERSITY_ADMIN'],
    permissions: ['system_settings.read', 'system_settings.update'],
  };

  const meta = { ipAddress: '127.0.0.1', userAgent: 'jest', requestId: 'req-1' };

  it('blocks non-super-admins from changing maintenance_mode', async () => {
    const systemSettingModel = {
      findAll: jest.fn().mockResolvedValue([
        {
          key: 'maintenance_mode',
          value: 'false',
          valueType: SettingValueType.BOOLEAN,
          isSensitive: false,
          save: jest.fn(),
        },
      ]),
    };
    const sequelize = { transaction: jest.fn() };
    const auditLogsService = { log: jest.fn() };

    const service = new SystemSettingsService(
      systemSettingModel as never,
      sequelize as never,
      auditLogsService as never,
    );

    await expect(
      service.updateMany(
        { settings: [{ key: 'maintenance_mode', value: 'true' }] },
        universityAdmin,
        meta,
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
