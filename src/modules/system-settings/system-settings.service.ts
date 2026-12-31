import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import {
  SettingValueType,
  SystemSetting,
} from './models/system-setting.model';
import { UpdateSystemSettingsDto } from './dto/system-settings.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { ROLE_CODES } from '../../common/constants/permissions.constant';
import { RequestMeta } from '../../common/utils/security.util';

const SUPER_ADMIN_ONLY_KEYS = new Set([
  'maintenance_mode',
  'student_profile_edit_allowed',
  'student_option_change_allowed',
  'student_correction_request_allowed',
  'college_admission_open',
  'college_spot_admission_open',
  'allotment_fee_payment_open',
  'final_admitted_verification_open',
]);

@Injectable()
export class SystemSettingsService {
  constructor(
    @InjectModel(SystemSetting)
    private readonly systemSettingModel: typeof SystemSetting,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getPublicSettings() {
    const rows = await this.systemSettingModel.findAll({
      where: { isPublic: true, isSensitive: false },
      order: [['key', 'ASC']],
    });

    const result: Record<string, string | number | boolean | unknown> = {};
    for (const row of rows) {
      result[row.key] = this.parseValue(row.value, row.valueType);
    }
    return result;
  }

  async findAll() {
    const rows = await this.systemSettingModel.findAll({
      where: { isSensitive: false },
      order: [['key', 'ASC']],
    });

    return rows.map((row) => ({
      key: row.key,
      value: row.value ?? '',
      parsedValue: this.parseValue(row.value, row.valueType),
      valueType: row.valueType,
      description: row.description,
      isPublic: row.isPublic,
      superAdminOnly: SUPER_ADMIN_ONLY_KEYS.has(row.key),
      updatedAt: row.updatedAt,
    }));
  }

  async updateMany(
    dto: UpdateSystemSettingsDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const keys = dto.settings.map((s) => s.key);
    const existingRows = await this.systemSettingModel.findAll({
      where: { key: keys, isSensitive: false },
    });

    const rowMap = new Map(existingRows.map((r) => [r.key, r]));
    const actorIsSuperAdmin = actor.roles.includes(ROLE_CODES.SUPER_ADMIN);

    const changes: Record<string, { before: string | null; after: string }> = {};

    for (const item of dto.settings) {
      const record = rowMap.get(item.key);
      if (!record) {
        throw new BadRequestException(`Unknown or restricted setting key: '${item.key}'.`);
      }

      if (SUPER_ADMIN_ONLY_KEYS.has(item.key) && !actorIsSuperAdmin) {
        throw new ForbiddenException(
          `Only a Super Administrator can update '${item.key}'.`,
        );
      }

      this.validateValueForType(item.key, item.value, record.valueType);

      if (record.value !== item.value) {
        changes[item.key] = {
          before: record.value,
          after: item.value,
        };
      }
    }

    await this.sequelize.transaction(async (transaction) => {
      for (const item of dto.settings) {
        const record = rowMap.get(item.key)!;
        record.value = item.value;
        record.updatedBy = actor.id;
        await record.save({ transaction });
      }
    });

    if (Object.keys(changes).length > 0) {
      await this.auditLogsService.log({
        actorUserId: actor.id,
        action: 'SYSTEM_SETTINGS_UPDATE',
        module: 'system_settings',
        resourceType: 'system_setting',
        outcome: AuditOutcome.SUCCESS,
        summary: { changes },
        meta,
      });
    }

    return this.findAll();
  }

  private validateValueForType(
    key: string,
    value: string,
    type: SettingValueType,
  ): void {
    if (type === SettingValueType.BOOLEAN) {
      if (value !== 'true' && value !== 'false') {
        throw new BadRequestException(
          `Setting '${key}' must be 'true' or 'false'.`,
        );
      }
    } else if (type === SettingValueType.NUMBER) {
      if (Number.isNaN(Number(value))) {
        throw new BadRequestException(`Setting '${key}' must be a valid number.`);
      }
    } else if (type === SettingValueType.JSON) {
      try {
        JSON.parse(value);
      } catch {
        throw new BadRequestException(`Setting '${key}' must be valid JSON.`);
      }
    }
  }

  private parseValue(value: string | null, type: SettingValueType): unknown {
    if (value === null) return null;
    switch (type) {
      case SettingValueType.BOOLEAN:
        return value === 'true';
      case SettingValueType.NUMBER:
        return Number(value);
      case SettingValueType.JSON:
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      default:
        return value;
    }
  }
}
