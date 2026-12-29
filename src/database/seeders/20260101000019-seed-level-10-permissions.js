'use strict';

const crypto = require('crypto');

const LEVEL_10_PERMISSIONS = [
  { code: 'college.students.view', name: 'View College Allotted & Admitted Students', module: 'college_operations', action: 'read' },
  { code: 'college.rank_lists.view', name: 'View College Scoped Published Rank Lists', module: 'college_operations', action: 'read' },
  { code: 'college.transfers.view', name: 'View College Transferred Students', module: 'college_operations', action: 'read' },
  { code: 'college.transfers.manage', name: 'Create & Approve Official Student Transfers', module: 'college_operations', action: 'manage' },
  { code: 'college.transfers.acknowledge', name: 'Acknowledge College Transfer In/Out', module: 'college_operations', action: 'update' },
  { code: 'college.tc.view', name: 'View Transfer Certificates', module: 'college_operations', action: 'read' },
  { code: 'college.tc.issue', name: 'Issue & Reissue Transfer Certificates', module: 'college_operations', action: 'create' },
  { code: 'college.vacancy.view', name: 'View Seat Matrix, Quotas & Live Vacancies', module: 'college_operations', action: 'read' },
  { code: 'college.spot_admission.configure', name: 'Configure & Authorise Spot Admission Sessions', module: 'college_operations', action: 'manage' },
  { code: 'college.spot_admission.manage', name: 'Conduct Authorised College Spot Admissions', module: 'college_operations', action: 'create' },
  { code: 'college.messages.manage', name: 'Participate in College-Section Messaging', module: 'college_operations', action: 'manage' },
  { code: 'college.reports.export', name: 'View & Export College Admission Registers', module: 'college_operations', action: 'read' },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const p of LEVEL_10_PERMISSIONS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM permissions WHERE code = ? LIMIT 1',
        { replacements: [p.code] },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('permissions', [
          {
            public_id: crypto.randomUUID(),
            code: p.code,
            name: p.name,
            module: p.module,
            action: p.action,
            description: p.name,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    const [roles] = await queryInterface.sequelize.query(
      "SELECT id, code FROM roles WHERE code IN ('SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'SECTION_STAFF', 'COLLEGE_ADMIN', 'COLLEGE_STAFF')",
    );
    const [perms] = await queryInterface.sequelize.query(
      'SELECT id, code FROM permissions WHERE module = ?',
      { replacements: ['college_operations'] },
    );

    const collegeOpsPerms = new Set([
      'college.students.view',
      'college.rank_lists.view',
      'college.transfers.view',
      'college.transfers.acknowledge',
      'college.tc.view',
      'college.tc.issue',
      'college.vacancy.view',
      'college.spot_admission.manage',
      'college.messages.manage',
      'college.reports.export',
    ]);

    const sectionPerms = new Set([
      'college.students.view',
      'college.rank_lists.view',
      'college.transfers.view',
      'college.transfers.manage',
      'college.tc.view',
      'college.vacancy.view',
      'college.spot_admission.configure',
      'college.messages.manage',
      'college.reports.export',
    ]);

    for (const role of roles) {
      for (const perm of perms) {
        const allow =
          role.code === 'SUPER_ADMIN' ||
          role.code === 'UNIVERSITY_ADMIN' ||
          ((role.code === 'COLLEGE_ADMIN' || role.code === 'COLLEGE_STAFF') &&
            collegeOpsPerms.has(perm.code)) ||
          (role.code === 'SECTION_STAFF' && sectionPerms.has(perm.code));

        if (!allow) continue;
        const [exists] = await queryInterface.sequelize.query(
          'SELECT id FROM role_permissions WHERE role_id = ? AND permission_id = ? LIMIT 1',
          { replacements: [role.id, perm.id] },
        );
        if (exists.length === 0) {
          await queryInterface.bulkInsert('role_permissions', [
            { role_id: role.id, permission_id: perm.id, assigned_at: now },
          ]);
        }
      }
    }
  },

  async down() {
    // Non-destructive rollback
  },
};
