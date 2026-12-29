'use strict';

const crypto = require('crypto');

/**
 * Syncs COLLEGE_ADMIN and COLLEGE_STAFF permissions:
 * 1. Adds `college_staff.manage` exclusively to COLLEGE_ADMIN (and SUPER_ADMIN for audit/system integrity).
 * 2. Ensures COLLEGE_ADMIN has full college operational permissions across Levels 1–9.
 * 3. Mirrors every COLLEGE_ADMIN permission onto COLLEGE_STAFF EXCEPT staff management
 *    (`college_staff.manage`, `college_users.assign`), ensuring College Staff can perform all
 *    college duties except managing college staff accounts.
 */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // 1. Ensure `college_staff.manage` permission exists
    const [existingPerm] = await queryInterface.sequelize.query(
      "SELECT id FROM permissions WHERE code = 'college_staff.manage' LIMIT 1",
    );
    if (existingPerm.length === 0) {
      await queryInterface.bulkInsert('permissions', [
        {
          public_id: crypto.randomUUID(),
          code: 'college_staff.manage',
          name: 'Manage College Staff Accounts',
          module: 'colleges',
          action: 'manage',
          description:
            'Allows a College Administrator to create, edit, reset credentials, and deactivate College Staff accounts for their assigned college.',
          created_at: now,
          updated_at: now,
        },
      ]);
    }

    const [roles] = await queryInterface.sequelize.query(
      "SELECT id, code FROM roles WHERE code IN ('COLLEGE_ADMIN', 'COLLEGE_STAFF')",
    );
    const collegeAdminRole = roles.find((r) => r.code === 'COLLEGE_ADMIN');
    const collegeStaffRole = roles.find((r) => r.code === 'COLLEGE_STAFF');
    if (!collegeAdminRole || !collegeStaffRole) {
      return;
    }

    // 2. Baseline college operational permissions for COLLEGE_ADMIN (beyond what earlier seeders granted)
    const ensureCollegeAdminCodes = [
      'dashboard.read',
      'academic_years.read',
      'admission_types.read',
      'admission_cycles.read',
      'profile.read',
      'profile.update',
      'password.change',
      'colleges.read',
      'courses.read',
      'college_course_offerings.read',
      'affiliations.read',
      'course_intakes.read',
      'course_intakes.create',
      'course_intakes.update',
      'course_intakes.submit',
      'admission_config.read_public',
      'college_staff.manage',
    ];

    const [allPerms] = await queryInterface.sequelize.query(
      'SELECT id, code FROM permissions',
    );
    const permByCode = new Map(allPerms.map((p) => [p.code, p.id]));

    for (const code of ensureCollegeAdminCodes) {
      const permId = permByCode.get(code);
      if (!permId) continue;
      const [exists] = await queryInterface.sequelize.query(
        'SELECT id FROM role_permissions WHERE role_id = ? AND permission_id = ? LIMIT 1',
        { replacements: [collegeAdminRole.id, permId] },
      );
      if (exists.length === 0) {
        await queryInterface.bulkInsert('role_permissions', [
          { role_id: collegeAdminRole.id, permission_id: permId, assigned_at: now },
        ]);
      }
    }

    // 3. Mirror ALL COLLEGE_ADMIN permissions to COLLEGE_STAFF EXCEPT staff management
    const excludedForStaff = new Set(['college_staff.manage', 'college_users.assign']);

    const [adminPerms] = await queryInterface.sequelize.query(
      `SELECT p.id, p.code
       FROM role_permissions rp
       INNER JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = ?`,
      { replacements: [collegeAdminRole.id] },
    );

    for (const p of adminPerms) {
      if (excludedForStaff.has(p.code)) {
        // Ensure excluded permissions are not granted to COLLEGE_STAFF
        await queryInterface.sequelize.query(
          'DELETE FROM role_permissions WHERE role_id = ? AND permission_id = ?',
          { replacements: [collegeStaffRole.id, p.id] },
        );
        continue;
      }

      const [exists] = await queryInterface.sequelize.query(
        'SELECT id FROM role_permissions WHERE role_id = ? AND permission_id = ? LIMIT 1',
        { replacements: [collegeStaffRole.id, p.id] },
      );
      if (exists.length === 0) {
        await queryInterface.bulkInsert('role_permissions', [
          { role_id: collegeStaffRole.id, permission_id: p.id, assigned_at: now },
        ]);
      }
    }
  },

  async down() {
    // Non-destructive rollback
  },
};
