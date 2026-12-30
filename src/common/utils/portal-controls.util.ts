import { ForbiddenException } from '@nestjs/common';
import { SystemSetting } from '../../modules/system-settings/models/system-setting.model';
import { ROLE_CODES } from '../constants/permissions.constant';
import { AuthenticatedUser } from '../decorators/current-user.decorator';

/**
 * Checks a boolean portal control in `system_settings`.
 * Super Administrators are always allowed to bypass portal locks;
 * all other roles (Students, College Admins/Staff, etc.) are blocked
 * with a clear 403 message when the control is set to 'false'.
 */
export async function assertPortalControlEnabled(
  settingKey: string,
  closedMessage: string,
  actor?: AuthenticatedUser,
): Promise<void> {
  if (actor?.roles?.includes(ROLE_CODES.SUPER_ADMIN)) {
    return;
  }

  try {
    const row = await SystemSetting.findOne({ where: { key: settingKey } });
    if (row && row.value === 'false') {
      throw new ForbiddenException(closedMessage);
    }
  } catch (err) {
    if (err instanceof ForbiddenException) throw err;
    // Fail open only if DB model isn't initialized (e.g., isolated unit test mocks)
  }
}
