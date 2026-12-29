import { ForbiddenException } from '@nestjs/common';
import { CollegesService } from './colleges.service';
import { ROLE_CODES } from '../../common/constants/permissions.constant';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('CollegesService (college scoping & staff duty)', () => {
  const collegeAdmin: AuthenticatedUser = {
    id: 10,
    publicId: 'user-col-10',
    fullName: 'College Admin',
    email: 'principal@college.edu',
    mobile: null,
    roles: [ROLE_CODES.COLLEGE_ADMIN],
    permissions: ['colleges.read', 'college_staff.manage'],
  };

  const collegeStaff: AuthenticatedUser = {
    id: 11,
    publicId: 'user-col-11',
    fullName: 'College Staff',
    email: 'staff@college.edu',
    mobile: null,
    roles: [ROLE_CODES.COLLEGE_STAFF],
    permissions: ['colleges.read'],
  };

  const universityAdmin: AuthenticatedUser = {
    id: 1,
    publicId: 'user-uni-1',
    fullName: 'Uni Admin',
    email: 'admin@kannuruniversity.ac.in',
    mobile: null,
    roles: [ROLE_CODES.UNIVERSITY_ADMIN],
    permissions: ['colleges.read'],
  };

  function buildService(assignedCollegeIds: number[]) {
    const collegeModel = {
      findOne: jest.fn().mockResolvedValue({ id: 101, publicId: 'col-101' }),
    };
    const userCollegeAssignmentModel = {
      findAll: jest
        .fn()
        .mockResolvedValue(assignedCollegeIds.map((collegeId) => ({ collegeId }))),
    };
    return new CollegesService(
      collegeModel as never,
      {} as never,
      {} as never,
      {} as never,
      userCollegeAssignmentModel as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { log: jest.fn() } as never,
    );
  }

  it('blocks COLLEGE_ADMIN from accessing an unassigned college', async () => {
    const service = buildService([101]);
    await expect(service.assertCollegeAccess(collegeAdmin, 202)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows COLLEGE_ADMIN to access their assigned college', async () => {
    const service = buildService([101]);
    await expect(
      service.assertCollegeAccess(collegeAdmin, 101),
    ).resolves.toBeUndefined();
  });

  it('allows UNIVERSITY_ADMIN unrestricted college access', async () => {
    const service = buildService([]);
    await expect(
      service.assertCollegeAccess(universityAdmin, 999),
    ).resolves.toBeUndefined();
  });

  it('blocks COLLEGE_STAFF from creating staff accounts', async () => {
    const service = buildService([101]);
    await expect(
      service.createCollegeStaff(
        'col-101',
        {
          fullName: 'New Staff',
          email: 'newstaff@college.edu',
          password: 'Password@123',
        },
        collegeStaff,
        { ipAddress: null, userAgent: null, requestId: null },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks UNIVERSITY_ADMIN from creating college staff (strictly COLLEGE_ADMIN duty)', async () => {
    const service = buildService([]);
    await expect(
      service.createCollegeStaff(
        'col-101',
        {
          fullName: 'New Staff',
          email: 'newstaff@college.edu',
          password: 'Password@123',
        },
        universityAdmin,
        { ipAddress: null, userAgent: null, requestId: null },
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
