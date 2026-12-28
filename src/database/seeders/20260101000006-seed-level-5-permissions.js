'use strict';

const crypto = require('crypto');

const LEVEL_5_PERMISSIONS = [
  { code: 'eligibility_rules.read', name: 'View Eligibility & Index Rules', module: 'eligibility_rules', action: 'read' },
  { code: 'eligibility_rules.create', name: 'Create Calculation Rule Sets', module: 'eligibility_rules', action: 'create' },
  { code: 'eligibility_rules.update', name: 'Update Draft Rule Sets', module: 'eligibility_rules', action: 'update' },
  { code: 'eligibility_rules.test', name: 'Simulate & Test Calculation Rules', module: 'eligibility_rules', action: 'test' },
  { code: 'eligibility_rules.submit_approval', name: 'Submit Rule Sets for Approval', module: 'eligibility_rules', action: 'submit_approval' },
  { code: 'eligibility_rules.approve', name: 'Approve Calculation Rule Sets', module: 'eligibility_rules', action: 'approve' },
  { code: 'eligibility_rules.publish', name: 'Publish Calculation Rule Sets', module: 'eligibility_rules', action: 'publish' },
  { code: 'course_evaluations.read', name: 'View Course Evaluations', module: 'course_evaluations', action: 'read' },
  { code: 'course_evaluations.preview', name: 'Run Course Evaluation Preview', module: 'course_evaluations', action: 'preview' },
  { code: 'course_evaluations.run_batch', name: 'Run Bulk Course Evaluation Batch', module: 'course_evaluations', action: 'run_batch' },
  { code: 'course_evaluations.recalculate', name: 'Recalculate Course Evaluations', module: 'course_evaluations', action: 'recalculate' },
  { code: 'course_evaluations.export', name: 'Export Course Evaluations', module: 'course_evaluations', action: 'export' },
  { code: 'course_evaluations.view_sensitive_inputs', name: 'View Sensitive Evaluation Inputs', module: 'course_evaluations', action: 'view_sensitive_inputs' },
];

const ROLE_ASSIGNMENTS = {
  SUPER_ADMIN: LEVEL_5_PERMISSIONS.map((p) => p.code),
  UNIVERSITY_ADMIN: LEVEL_5_PERMISSIONS.map((p) => p.code),
  SECTION_STAFF: [
    'eligibility_rules.read',
    'eligibility_rules.test',
    'course_evaluations.read',
    'course_evaluations.preview',
  ],
  STUDENT: ['course_evaluations.preview'],
};

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    for (const perm of LEVEL_5_PERMISSIONS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM permissions WHERE code = :code LIMIT 1',
        { replacements: { code: perm.code } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('permissions', [
          {
            public_id: crypto.randomUUID(),
            name: perm.name,
            code: perm.code,
            module: perm.module,
            action: perm.action,
            description: perm.name,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    const [roles] = await queryInterface.sequelize.query('SELECT id, code FROM roles');
    const [perms] = await queryInterface.sequelize.query('SELECT id, code FROM permissions');
    const roleMap = new Map(roles.map((r) => [r.code, r.id]));
    const permMap = new Map(perms.map((p) => [p.code, p.id]));

    for (const [roleCode, codes] of Object.entries(ROLE_ASSIGNMENTS)) {
      const roleId = roleMap.get(roleCode);
      if (!roleId) continue;
      for (const permCode of codes) {
        const permId = permMap.get(permCode);
        if (!permId) continue;
        const [existing] = await queryInterface.sequelize.query(
          'SELECT id FROM role_permissions WHERE role_id = :roleId AND permission_id = :permId LIMIT 1',
          { replacements: { roleId, permId } },
        );
        if (existing.length === 0) {
          await queryInterface.bulkInsert('role_permissions', [
            { role_id: roleId, permission_id: permId, assigned_at: now },
          ]);
        }
      }
    }
  },

  async down(queryInterface) {
    const codes = LEVEL_5_PERMISSIONS.map((p) => p.code);
    await queryInterface.sequelize.query(
      'DELETE rp FROM role_permissions rp INNER JOIN permissions p ON p.id = rp.permission_id WHERE p.code IN (:codes)',
      { replacements: { codes } },
    );
    await queryInterface.bulkDelete('permissions', { code: codes });
  },
};
