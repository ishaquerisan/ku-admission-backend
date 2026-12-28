import { AuthenticatedUser } from '../decorators/current-user.decorator';
import { ROLE_CODES } from '../constants/permissions.constant';

export function isCollegeScopedActor(actor: AuthenticatedUser): boolean {
  const isUniversityLevel =
    actor.roles.includes(ROLE_CODES.SUPER_ADMIN) ||
    actor.roles.includes(ROLE_CODES.UNIVERSITY_ADMIN) ||
    actor.roles.includes(ROLE_CODES.SECTION_STAFF);

  if (isUniversityLevel) {
    return false;
  }

  return (
    actor.roles.includes(ROLE_CODES.COLLEGE_ADMIN) ||
    actor.roles.includes(ROLE_CODES.COLLEGE_STAFF)
  );
}
