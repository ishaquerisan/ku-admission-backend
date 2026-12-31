'use strict';

const crypto = require('crypto');

const LEVEL_12_PERMISSIONS = [
  { code: 'post_allotment.view', name: 'View Post-Allotment Overview & Reconciliation', module: 'post_allotment', action: 'read' },
  { code: 'post_allotment.closeout', name: 'Preview & Confirm Final Central Allotment Close-Out', module: 'post_allotment', action: 'manage' },
  { code: 'college.quota.propose', name: 'Propose & Submit College Quota Admissions', module: 'post_allotment', action: 'create' },
  { code: 'section.quota.decide', name: 'Review & Approve College Quota Proposals', module: 'post_allotment', action: 'approve' },
  { code: 'college.final_register.submit', name: 'Submit Final College Admission Register', module: 'post_allotment', action: 'create' },
  { code: 'section.final_register.review', name: 'Review & Approve/Return Final College Registers', module: 'post_allotment', action: 'approve' },
  { code: 'final_dataset.reconcile', name: 'Run Final Joined-Student Reconciliation & Snapshot', module: 'post_allotment', action: 'create' },
  { code: 'final_dataset.approve_lock', name: 'Approve & Lock Final Exam-Ready Admission Dataset', module: 'post_allotment', action: 'approve' },
  { code: 'final_dataset.amend', name: 'Request & Approve Controlled Post-Lock Amendments', module: 'post_allotment', action: 'manage' },
  { code: 'exam_handoff.export', name: 'Export Idempotent Exam-Ready Student Dataset', module: 'post_allotment', action: 'read' },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const p of LEVEL_12_PERMISSIONS) {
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
      { replacements: ['post_allotment'] },
    );

    const collegePerms = new Set([
      'post_allotment.view',
      'college.quota.propose',
      'college.final_register.submit',
    ]);
    const sectionPerms = new Set([
      'post_allotment.view',
      'post_allotment.closeout',
      'section.quota.decide',
      'section.final_register.review',
      'final_dataset.reconcile',
      'final_dataset.amend',
    ]);

    for (const role of roles) {
      for (const perm of perms) {
        const allow =
          role.code === 'SUPER_ADMIN' ||
          role.code === 'UNIVERSITY_ADMIN' ||
          ((role.code === 'COLLEGE_ADMIN' || role.code === 'COLLEGE_STAFF') &&
            collegePerms.has(perm.code)) ||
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
