'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const LEVEL_11_PERMISSIONS = [
  { code: 'section.dashboard.view', name: 'View Section Administration Dashboard', module: 'section_admin', action: 'read' },
  { code: 'section.statistics.view', name: 'View Live Section Admission Statistics', module: 'section_admin', action: 'read' },
  { code: 'section.students.view', name: 'Search & View Section Students', module: 'section_admin', action: 'read' },
  { code: 'section.students.verify', name: 'Verify Student Profile & Claims', module: 'section_admin', action: 'update' },
  { code: 'section.students.edit', name: 'Controlled Student Profile Editing', module: 'section_admin', action: 'update' },
  { code: 'section.corrections.process', name: 'Review & Apply Student Correction Requests', module: 'section_admin', action: 'manage' },
  { code: 'section.refunds.view', name: 'View Refund Queue & Reconciliation', module: 'section_admin', action: 'read' },
  { code: 'section.refunds.process', name: 'Review, Approve & Reconcile Refunds', module: 'section_admin', action: 'manage' },
  { code: 'section.trial_registration.manage', name: 'Manage Isolated Trial Student Registrations', module: 'section_admin', action: 'manage' },
  { code: 'section.memos.issue', name: 'Draft & Issue Re-admit / Reconsider Memos', module: 'section_admin', action: 'create' },
  { code: 'section.memos.approve', name: 'Approve Re-admit / Reconsider Memos (Maker-Checker)', module: 'section_admin', action: 'approve' },
  { code: 'section.special_admissions.manage', name: 'Configure & Evaluate Special Admission Routes', module: 'section_admin', action: 'manage' },
  { code: 'section.work_queue.view', name: 'View Section Staff Work Queue', module: 'section_admin', action: 'read' },
  { code: 'section.reports.export', name: 'Export Section Administration Registers', module: 'section_admin', action: 'read' },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const p of LEVEL_11_PERMISSIONS) {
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
      "SELECT id, code FROM roles WHERE code IN ('SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'SECTION_STAFF')",
    );
    const [perms] = await queryInterface.sequelize.query(
      'SELECT id, code FROM permissions WHERE module = ?',
      { replacements: ['section_admin'] },
    );

    for (const role of roles) {
      for (const perm of perms) {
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

    // Seed sample SECTION_STAFF login for testing (section.ug@ku-sample.ac.in / SectionStaff@123)
    const sectionRole = roles.find((r) => r.code === 'SECTION_STAFF');
    if (sectionRole) {
      const email = 'section.ug@ku-sample.ac.in';
      const [existingUser] = await queryInterface.sequelize.query(
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        { replacements: [email] },
      );
      let userId;
      if (existingUser.length > 0) {
        userId = existingUser[0].id;
      } else {
        const hash = await bcrypt.hash('SectionStaff@123', 12);
        await queryInterface.bulkInsert('users', [
          {
            public_id: crypto.randomUUID(),
            full_name: 'UG Admission Section Officer',
            email,
            mobile: '9847301001',
            password_hash: hash,
            status: 'ACTIVE',
            email_verified_at: now,
            created_at: now,
            updated_at: now,
          },
        ]);
        const [inserted] = await queryInterface.sequelize.query(
          'SELECT id FROM users WHERE email = ? LIMIT 1',
          { replacements: [email] },
        );
        userId = inserted[0].id;
      }

      const [existingUR] = await queryInterface.sequelize.query(
        'SELECT id FROM user_roles WHERE user_id = ? AND role_id = ? LIMIT 1',
        { replacements: [userId, sectionRole.id] },
      );
      if (existingUR.length === 0) {
        await queryInterface.bulkInsert('user_roles', [
          { user_id: userId, role_id: sectionRole.id, assigned_at: now },
        ]);
      }
    }
  },

  async down() {
    // Non-destructive rollback
  },
};
