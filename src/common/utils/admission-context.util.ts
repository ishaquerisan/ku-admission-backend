import { ForbiddenException } from '@nestjs/common';
import { RequestWithContext, AuthenticatedUser } from '../decorators/current-user.decorator';
import { AdmissionType } from '../../modules/admissions-platform/models/admission-type.model';
import { UserAdmissionTypeAssignment } from '../../modules/admissions-platform/models/user-admission-type-assignment.model';
import { ProgrammeLevel } from '../../modules/courses/models/course.model';

export interface ResolvedAdmissionContext {
  admissionTypeId: number;
  admissionTypePublicId: string;
  admissionTypeCode: string;
}

/**
 * Extracts and validates the active admission stream (e.g. UG, PG, BED, PG_DEPT)
 * from the `X-Admission-Type-Id` request header (or optional explicit publicId).
 *
 * Returns `null` when no stream header is provided (preserving backward compatibility
 * for scripts, tests, and student/common endpoints).
 */
export async function resolveAdmissionContextFromRequest(
  req?: RequestWithContext,
  actor?: AuthenticatedUser,
  explicitTypePublicId?: string,
): Promise<ResolvedAdmissionContext | null> {
  const rawHeader = req?.headers?.['x-admission-type-id'];
  const headerVal = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  const targetPublicId = (explicitTypePublicId || headerVal || '').trim();

  if (!targetPublicId) {
    return null;
  }

  const admissionType = await AdmissionType.findOne({
    where: { publicId: targetPublicId, isActive: true },
  });
  if (!admissionType) {
    return null;
  }

  if (actor) {
    const isGlobalAdmin = actor.roles.some((r) =>
      ['SUPER_ADMIN', 'UNIVERSITY_ADMIN'].includes(r),
    );
    const isCollegePortalUser = actor.roles.some((r) =>
      ['COLLEGE_ADMIN', 'COLLEGE_STAFF'].includes(r),
    );
    if (!isGlobalAdmin) {
      const userAssignments = await UserAdmissionTypeAssignment.findAll({
        where: { userId: actor.id },
        attributes: ['admissionTypeId'],
      });
      const hasExplicitMatch = userAssignments.some(
        (a) => a.admissionTypeId === admissionType.id,
      );
      if (!hasExplicitMatch && !(isCollegePortalUser && userAssignments.length === 0)) {
        throw new ForbiddenException(
          `You do not have permission to access the '${admissionType.code}' admission stream.`,
        );
      }
    }
  }

  return {
    admissionTypeId: admissionType.id,
    admissionTypePublicId: admissionType.publicId,
    admissionTypeCode: admissionType.code,
  };
}

/**
 * Maps an admission stream code to its corresponding ProgrammeLevel in the shared `courses` table.
 * Returns `null` for streams that do not map 1:1 to a single ProgrammeLevel enum value.
 */
export function mapAdmissionStreamToProgrammeLevel(
  streamCode: string | null | undefined,
): ProgrammeLevel | null {
  if (!streamCode) return null;
  const code = streamCode.trim().toUpperCase();
  if (code === 'UG') return ProgrammeLevel.UG;
  if (code === 'PG' || code === 'PG_DEPT') return ProgrammeLevel.PG;
  if (code === 'DIPLOMA') return ProgrammeLevel.DIPLOMA;
  if (code === 'INTEGRATED') return ProgrammeLevel.INTEGRATED;
  return null;
}
