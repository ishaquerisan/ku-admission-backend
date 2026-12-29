'use strict';
const crypto = require('crypto');

const LEVEL_9_PERMISSIONS = [
  ['admission_confirmation.view', 'View admission confirmation details', 'admission_confirmation'],
  ['admission_confirmation.accept_student', 'Accept published allotment as student', 'admission_confirmation'],
  ['admission_confirmation.decline_student', 'Decline published allotment as student', 'admission_confirmation'],
  ['admission_fee.view', 'View admission fee schedules and assessments', 'admission_confirmation'],
  ['admission_fee.manage', 'Create and publish admission fee schedules', 'admission_confirmation'],
  ['payment.initiate', 'Initiate SBI e-Pay admission fee payment', 'admission_confirmation'],
  ['payment.view_own', 'View own payment attempts and receipts', 'admission_confirmation'],
  ['payment.view_college_scope', 'View read-only payment status for college allotted students', 'admission_confirmation'],
  ['payment.view_university_scope', 'View university-wide payment transactions and summary', 'admission_confirmation'],
  ['payment.reconcile', 'Run server-side SBI e-Pay payment reconciliation', 'admission_confirmation'],
  ['payment.export', 'Export payment reports', 'admission_confirmation'],
  ['college_reporting.view', 'View college reporting status of allotted students', 'admission_confirmation'],
  ['college_reporting.record', 'Record physical college reporting of allotted students', 'admission_confirmation'],
  ['document_verification.view', 'View original document verification checklist', 'admission_confirmation'],
  ['document_verification.verify', 'Record physical original document verification', 'admission_confirmation'],
  ['defect_memo.create', 'Issue formal defect memo for missing/defective originals', 'admission_confirmation'],
  ['defect_memo.view', 'View defect memos and student responses', 'admission_confirmation'],
  ['defect_memo.respond_student', 'Acknowledge and respond to defect memos as student', 'admission_confirmation'],
  ['defect_memo.reverify', 'Re-verify student defect memo correction', 'admission_confirmation'],
  ['defect_memo.resolve', 'Resolve or reject defect memos', 'admission_confirmation'],
  ['joining.temporary', 'Record temporary joining at allotted college', 'admission_confirmation'],
  ['joining.permanent', 'Record permanent joining at allotted college', 'admission_confirmation'],
  ['joining.convert_to_permanent', 'Convert temporary joining to permanent joining', 'admission_confirmation'],
  ['joining.cancel', 'Cancel or reverse joining with audit reason', 'admission_confirmation'],
  ['admission_status.view', 'View derived admission confirmation status and timeline', 'admission_confirmation'],
  ['admission_reports.view', 'View admission confirmation and joining reports', 'admission_confirmation'],
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const [code, name, moduleName] of LEVEL_9_PERMISSIONS) {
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
      "SELECT id, code FROM roles WHERE code IN ('SUPER_ADMIN','UNIVERSITY_ADMIN','SECTION_STAFF','COLLEGE_ADMIN','COLLEGE_STAFF','STUDENT')",
    );
    const [perms] = await queryInterface.sequelize.query(
      'SELECT id, code FROM permissions WHERE code IN (?)',
      { replacements: [LEVEL_9_PERMISSIONS.map((p) => p[0])] },
    );

    const studentPerms = new Set([
      'admission_confirmation.view',
      'admission_confirmation.accept_student',
      'admission_confirmation.decline_student',
      'admission_fee.view',
      'payment.initiate',
      'payment.view_own',
      'defect_memo.view',
      'defect_memo.respond_student',
      'admission_status.view',
    ]);

    const collegePerms = new Set([
      'admission_confirmation.view',
      'payment.view_college_scope',
      'college_reporting.view',
      'college_reporting.record',
      'document_verification.view',
      'document_verification.verify',
      'defect_memo.create',
      'defect_memo.view',
      'defect_memo.reverify',
      'defect_memo.resolve',
      'joining.temporary',
      'joining.permanent',
      'joining.convert_to_permanent',
      'joining.cancel',
      'admission_status.view',
    ]);

    const sectionPerms = new Set([
      'admission_confirmation.view',
      'admission_fee.view',
      'payment.view_university_scope',
      'payment.reconcile',
      'college_reporting.view',
      'document_verification.view',
      'defect_memo.view',
      'admission_status.view',
      'admission_reports.view',
    ]);

    for (const role of roles) {
      for (const perm of perms) {
        const allow =
          role.code === 'SUPER_ADMIN' ||
          role.code === 'UNIVERSITY_ADMIN' ||
          ((role.code === 'COLLEGE_ADMIN' || role.code === 'COLLEGE_STAFF') &&
            collegePerms.has(perm.code)) ||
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
