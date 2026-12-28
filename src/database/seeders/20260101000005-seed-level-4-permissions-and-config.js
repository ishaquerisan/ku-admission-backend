'use strict';

const crypto = require('crypto');

const LEVEL_4_PERMISSIONS = [
  // Student self-service
  { code: 'student_profile.read_own', name: 'Read Own Student Profile', module: 'student_profiles', action: 'read_own' },
  { code: 'student_profile.update_own', name: 'Update Own Student Profile', module: 'student_profiles', action: 'update_own' },
  { code: 'applications.create_own', name: 'Create Own Application', module: 'applications', action: 'create_own' },
  { code: 'applications.read_own', name: 'Read Own Applications', module: 'applications', action: 'read_own' },
  { code: 'applications.update_draft_own', name: 'Update Own Application Draft', module: 'applications', action: 'update_draft_own' },
  { code: 'applications.submit_own', name: 'Submit Own Application', module: 'applications', action: 'submit_own' },
  { code: 'applications.documents.manage_own', name: 'Manage Own Application Documents', module: 'applications', action: 'documents_manage_own' },

  // University / Section Admin
  { code: 'student_profiles.read', name: 'View Student Profiles', module: 'student_profiles', action: 'read' },
  { code: 'student_profiles.search', name: 'Search Student Profiles', module: 'student_profiles', action: 'search' },
  { code: 'student_profiles.export', name: 'Export Student Profiles', module: 'student_profiles', action: 'export' },
  { code: 'applications.read', name: 'View Applications', module: 'applications', action: 'read' },
  { code: 'applications.search', name: 'Search Applications', module: 'applications', action: 'search' },
  { code: 'applications.view_documents', name: 'View Application Documents', module: 'applications', action: 'view_documents' },
  { code: 'applications.view_sensitive_claims', name: 'View Sensitive Application Claims', module: 'applications', action: 'view_sensitive_claims' },
  { code: 'applications.manage_workflow', name: 'Manage Application Windows & Workflow', module: 'applications', action: 'manage_workflow' },
  { code: 'applications.export', name: 'Export Applications', module: 'applications', action: 'export' },
  { code: 'applications.view_audit', name: 'View Application Audit & History', module: 'applications', action: 'view_audit' },
];

const ROLE_ASSIGNMENTS = {
  STUDENT: [
    'student_profile.read_own',
    'student_profile.update_own',
    'applications.create_own',
    'applications.read_own',
    'applications.update_draft_own',
    'applications.submit_own',
    'applications.documents.manage_own',
    'admission_config.read_public',
  ],
  SUPER_ADMIN: LEVEL_4_PERMISSIONS.map((p) => p.code),
  UNIVERSITY_ADMIN: LEVEL_4_PERMISSIONS.filter((p) => !p.code.endsWith('_own')).map((p) => p.code),
  SECTION_STAFF: [
    'student_profiles.read',
    'student_profiles.search',
    'applications.read',
    'applications.search',
    'applications.view_documents',
    'applications.view_audit',
  ],
};

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const perm of LEVEL_4_PERMISSIONS) {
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
    const codes = LEVEL_4_PERMISSIONS.map((p) => p.code);
    await queryInterface.sequelize.query(
      'DELETE rp FROM role_permissions rp INNER JOIN permissions p ON p.id = rp.permission_id WHERE p.code IN (:codes)',
      { replacements: { codes } },
    );
    await queryInterface.bulkDelete('permissions', { code: codes });
  },
};
