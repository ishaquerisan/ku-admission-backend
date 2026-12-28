'use strict';

const crypto = require('crypto');

const INITIAL_ROLES = [
  {
    code: 'SUPER_ADMIN',
    name: 'Super Administrator',
    description: 'Complete system administration including security and maintenance controls.',
    is_system_role: true,
  },
  {
    code: 'UNIVERSITY_ADMIN',
    name: 'University Administrator',
    description: 'University-level administration excluding protected super-admin settings.',
    is_system_role: true,
  },
  {
    code: 'SECTION_STAFF',
    name: 'Section Staff',
    description: 'Access to assigned university section administrative workflows.',
    is_system_role: true,
  },
  {
    code: 'COLLEGE_ADMIN',
    name: 'College Administrator',
    description: 'College-scoped administrative access (college mapping added in Level 2).',
    is_system_role: true,
  },
  {
    code: 'COLLEGE_STAFF',
    name: 'College Staff',
    description: 'Limited college-scoped access (college mapping added in Level 2).',
    is_system_role: true,
  },
  {
    code: 'STUDENT',
    name: 'Student',
    description: 'Student admission portal access (registration workflow added in Level 4).',
    is_system_role: true,
  },
];

const INITIAL_PERMISSIONS = [
  { code: 'dashboard.read', name: 'View Dashboard', module: 'dashboard', action: 'read', description: 'View dashboard overview and summary metrics.' },
  { code: 'users.read', name: 'View Users', module: 'users', action: 'read', description: 'List and view user accounts.' },
  { code: 'users.create', name: 'Create Users', module: 'users', action: 'create', description: 'Create new user accounts.' },
  { code: 'users.update', name: 'Update Users', module: 'users', action: 'update', description: 'Edit user profile details and trigger password resets.' },
  { code: 'users.activate', name: 'Activate/Deactivate Users', module: 'users', action: 'activate', description: 'Change user account status.' },
  { code: 'roles.read', name: 'View Roles', module: 'roles', action: 'read', description: 'List and view roles.' },
  { code: 'roles.create', name: 'Create Roles', module: 'roles', action: 'create', description: 'Create custom roles.' },
  { code: 'roles.update', name: 'Update Roles', module: 'roles', action: 'update', description: 'Update role metadata and status.' },
  { code: 'permissions.read', name: 'View Permissions', module: 'permissions', action: 'read', description: 'View available system permissions.' },
  { code: 'roles.assign_permissions', name: 'Assign Permissions to Roles', module: 'roles', action: 'assign_permissions', description: 'Modify permission mappings for roles.' },
  { code: 'academic_years.read', name: 'View Academic Years', module: 'academic_years', action: 'read', description: 'List and view academic years.' },
  { code: 'academic_years.create', name: 'Create Academic Years', module: 'academic_years', action: 'create', description: 'Create new academic year records.' },
  { code: 'academic_years.update', name: 'Update Academic Years', module: 'academic_years', action: 'update', description: 'Update academic year details, close or archive.' },
  { code: 'academic_years.activate', name: 'Activate Academic Years', module: 'academic_years', action: 'activate', description: 'Set an academic year as active/current.' },
  { code: 'system_settings.read', name: 'View System Settings', module: 'system_settings', action: 'read', description: 'View system configuration settings.' },
  { code: 'system_settings.update', name: 'Update System Settings', module: 'system_settings', action: 'update', description: 'Modify general system configuration settings.' },
  { code: 'audit_logs.read', name: 'View Audit Logs', module: 'audit_logs', action: 'read', description: 'Inspect administrative and security audit logs.' },
  { code: 'profile.read', name: 'View Own Profile', module: 'profile', action: 'read', description: 'View own user profile.' },
  { code: 'profile.update', name: 'Update Own Profile', module: 'profile', action: 'update', description: 'Update own user profile.' },
  { code: 'password.change', name: 'Change Own Password', module: 'password', action: 'change', description: 'Change own account password.' },
];

const ROLE_PERMISSION_MATRIX = {
  SUPER_ADMIN: INITIAL_PERMISSIONS.map((p) => p.code),
  UNIVERSITY_ADMIN: [
    'dashboard.read',
    'users.read',
    'users.create',
    'users.update',
    'users.activate',
    'roles.read',
    'permissions.read',
    'academic_years.read',
    'academic_years.create',
    'academic_years.update',
    'academic_years.activate',
    'system_settings.read',
    'system_settings.update',
    'profile.read',
    'profile.update',
    'password.change',
  ],
  SECTION_STAFF: [
    'dashboard.read',
    'academic_years.read',
    'profile.read',
    'profile.update',
    'password.change',
  ],
  COLLEGE_ADMIN: [
    'dashboard.read',
    'academic_years.read',
    'profile.read',
    'profile.update',
    'password.change',
  ],
  COLLEGE_STAFF: [
    'dashboard.read',
    'profile.read',
    'profile.update',
    'password.change',
  ],
  STUDENT: ['profile.read', 'profile.update', 'password.change'],
};

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const role of INITIAL_ROLES) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM roles WHERE code = :code LIMIT 1',
        { replacements: { code: role.code } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('roles', [
          {
            public_id: crypto.randomUUID(),
            name: role.name,
            code: role.code,
            description: role.description,
            is_system_role: role.is_system_role,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    for (const perm of INITIAL_PERMISSIONS) {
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
            description: perm.description,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    const [roles] = await queryInterface.sequelize.query('SELECT id, code FROM roles');
    const [permissions] = await queryInterface.sequelize.query('SELECT id, code FROM permissions');

    const roleMap = new Map(roles.map((r) => [r.code, r.id]));
    const permMap = new Map(permissions.map((p) => [p.code, p.id]));

    for (const [roleCode, permCodes] of Object.entries(ROLE_PERMISSION_MATRIX)) {
      const roleId = roleMap.get(roleCode);
      if (!roleId) continue;

      for (const permCode of permCodes) {
        const permissionId = permMap.get(permCode);
        if (!permissionId) continue;

        const [existing] = await queryInterface.sequelize.query(
          'SELECT id FROM role_permissions WHERE role_id = :roleId AND permission_id = :permissionId LIMIT 1',
          { replacements: { roleId, permissionId } },
        );
        if (existing.length === 0) {
          await queryInterface.bulkInsert('role_permissions', [
            {
              role_id: roleId,
              permission_id: permissionId,
              assigned_at: now,
            },
          ]);
        }
      }
    }
  },

  async down(queryInterface) {
    const permCodes = INITIAL_PERMISSIONS.map((p) => p.code);
    const roleCodes = INITIAL_ROLES.map((r) => r.code);
    await queryInterface.sequelize.query(
      'DELETE rp FROM role_permissions rp INNER JOIN roles r ON r.id = rp.role_id WHERE r.code IN (:roleCodes)',
      { replacements: { roleCodes } },
    );
    await queryInterface.bulkDelete('permissions', { code: permCodes });
    await queryInterface.bulkDelete('roles', { code: roleCodes });
  },
};
