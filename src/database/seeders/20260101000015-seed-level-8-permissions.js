'use strict';
const crypto = require('crypto');

const LEVEL_8_PERMISSIONS = [
  ['preference.view', 'View own preference list and available offerings', 'allotment'],
  ['preference.create', 'Create draft preference list', 'allotment'],
  ['preference.update', 'Update and reorder draft preferences', 'allotment'],
  ['preference.submit', 'Submit preference list', 'allotment'],
  ['preference.lock', 'Lock preference list for allotment', 'allotment'],
  ['preference.reopen', 'Reopen locked student preference list', 'allotment'],
  ['preference.view_admin', 'View all student preferences and reports', 'allotment'],
  ['allotment.config.view', 'View allotment policy configuration', 'allotment'],
  ['allotment.config.manage', 'Manage allotment policy versions', 'allotment'],
  ['allotment.round.manage', 'Create, open, and close allotment rounds', 'allotment'],
  ['allotment.trial.run', 'Execute isolated IGCVR trial allotment runs', 'allotment'],
  ['allotment.run.validate', 'Validate allotment run inputs and invariants', 'allotment'],
  ['allotment.run.execute', 'Execute official IGCVR allotment runs', 'allotment'],
  ['allotment.run.cancel', 'Cancel pending or running allotment runs', 'allotment'],
  ['allotment.run.view', 'View allotment runs, phases, and diagnostics', 'allotment'],
  ['allotment.result.view', 'View allotment results and student self-allotments', 'allotment'],
  ['allotment.result.view_candidate_details', 'Inspect candidate-level IGCVR decision traces', 'allotment'],
  ['allotment.approve', 'Approve validated official allotment runs', 'allotment'],
  ['allotment.publish', 'Publish approved official allotment runs', 'allotment'],
  ['allotment.export', 'Export allotment results and vacancy reports', 'allotment'],
  ['allotment.history.view', 'View student allotment history and seat movements', 'allotment'],
  ['allotment.vacancy.view', 'View college/course/category seat vacancies', 'allotment'],
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const [code, name, moduleName] of LEVEL_8_PERMISSIONS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM permissions WHERE code = ? LIMIT 1',
        { replacements: [code] },
      );
      if (existing.length === 0) {
        const action = code.split('.').pop() || 'manage';
        await queryInterface.bulkInsert('permissions', [
          {
            public_id: crypto.randomUUID(),
            code,
            name,
            module: moduleName,
            action,
            description: name,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    const [roles] = await queryInterface.sequelize.query(
      "SELECT id, code FROM roles WHERE code IN ('SUPER_ADMIN','UNIVERSITY_ADMIN','SECTION_STAFF','STUDENT')",
    );
    const [perms] = await queryInterface.sequelize.query(
      'SELECT id, code FROM permissions WHERE code IN (?)',
      { replacements: [LEVEL_8_PERMISSIONS.map((p) => p[0])] },
    );

    const studentPerms = new Set([
      'preference.view',
      'preference.create',
      'preference.update',
      'preference.submit',
      'preference.lock',
      'allotment.result.view',
    ]);

    const sectionPerms = new Set([
      'preference.view_admin',
      'allotment.config.view',
      'allotment.trial.run',
      'allotment.run.validate',
      'allotment.run.view',
      'allotment.result.view',
      'allotment.result.view_candidate_details',
      'allotment.export',
      'allotment.history.view',
      'allotment.vacancy.view',
    ]);

    for (const role of roles) {
      for (const perm of perms) {
        const allow =
          role.code === 'SUPER_ADMIN' ||
          role.code === 'UNIVERSITY_ADMIN' ||
          (role.code === 'SECTION_STAFF' && sectionPerms.has(perm.code)) ||
          (role.code === 'STUDENT' && studentPerms.has(perm.code));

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
