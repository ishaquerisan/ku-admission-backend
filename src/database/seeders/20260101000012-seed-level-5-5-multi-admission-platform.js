'use strict';

const crypto = require('crypto');

const LEVEL_5_5_PERMISSIONS = [
  { code: 'admission_types.read', name: 'View Admission Streams/Types', module: 'admissions_platform', action: 'read' },
  { code: 'admission_types.manage', name: 'Manage Admission Streams/Types', module: 'admissions_platform', action: 'manage' },
  { code: 'programme_structures.read', name: 'View Programme Structures', module: 'admissions_platform', action: 'read' },
  { code: 'programme_structures.manage', name: 'Manage Programme Structures', module: 'admissions_platform', action: 'manage' },
  { code: 'admission_cycles.read', name: 'View Admission Cycles', module: 'admissions_platform', action: 'read' },
  { code: 'admission_cycles.manage', name: 'Manage Admission Cycles', module: 'admissions_platform', action: 'manage' },
  { code: 'qualification_types.read', name: 'View Qualification Types', module: 'admissions_platform', action: 'read' },
  { code: 'qualification_types.manage', name: 'Manage Qualification Types', module: 'admissions_platform', action: 'manage' },
  { code: 'stream_forms.read', name: 'View Stream Form Configurations', module: 'admissions_platform', action: 'read' },
  { code: 'stream_forms.manage', name: 'Manage Stream Form Configurations', module: 'admissions_platform', action: 'manage' },
  { code: 'ranking_policies.read', name: 'View Stream Ranking Policies', module: 'admissions_platform', action: 'read' },
  { code: 'ranking_policies.manage', name: 'Manage Stream Ranking Policies', module: 'admissions_platform', action: 'manage' },
  { code: 'ranking_policies.publish', name: 'Publish Stream Ranking Policies', module: 'admissions_platform', action: 'publish' },
  { code: 'admission_context.switch', name: 'Switch Active Admission Stream Context', module: 'admissions_platform', action: 'switch' },
];

const ADMISSION_TYPES = [
  {
    code: 'UG',
    name: 'Undergraduate Admission',
    description: 'Centralised Undergraduate (UG / FYUGP) admission stream.',
    display_order: 1,
    enabled_modules: JSON.stringify(['colleges', 'courses', 'boards_subjects', 'applications', 'eligibility', 'index_rules', 'evaluations', 'ranking_policy']),
    is_system_defined: true,
  },
  {
    code: 'PG',
    name: 'Postgraduate Admission',
    description: 'Centralised Postgraduate (PG) affiliated colleges admission stream.',
    display_order: 2,
    enabled_modules: JSON.stringify(['colleges', 'courses', 'qualifications', 'applications', 'eligibility', 'index_rules', 'evaluations', 'ranking_policy']),
    is_system_defined: true,
  },
  {
    code: 'BED',
    name: 'B.Ed Admission',
    description: 'Bachelor of Education (B.Ed) admission stream.',
    display_order: 3,
    enabled_modules: JSON.stringify(['colleges', 'courses', 'qualifications', 'applications', 'eligibility', 'index_rules', 'evaluations', 'ranking_policy']),
    is_system_defined: true,
  },
  {
    code: 'PG_DEPT',
    name: 'PG Department Admission',
    description: 'University Teaching Departments Postgraduate admission stream.',
    display_order: 4,
    enabled_modules: JSON.stringify(['departments', 'courses', 'qualifications', 'applications', 'eligibility', 'index_rules', 'evaluations', 'ranking_policy']),
    is_system_defined: true,
  },
];

const PROGRAMME_STRUCTURES = [
  { code: 'FYUGP', name: 'Four-Year Undergraduate Programme (FYUGP)', duration_value: 4, duration_unit: 'YEARS', level_or_award: 'UG Honours / Honours with Research' },
  { code: 'CBCSS', name: 'Choice Based Credit & Semester System (CBCSS)', duration_value: 3, duration_unit: 'YEARS', level_or_award: 'UG / PG Degree' },
  { code: 'SEMESTER', name: 'Semester-Based Programme', duration_value: 4, duration_unit: 'SEMESTERS', level_or_award: 'PG / Professional Degree' },
  { code: 'DIPLOMA', name: 'Diploma Programme', duration_value: 1, duration_unit: 'YEARS', level_or_award: 'Diploma' },
  { code: 'INTEGRATED', name: 'Integrated Programme', duration_value: 5, duration_unit: 'YEARS', level_or_award: 'Integrated Master Degree' },
  { code: 'CERTIFICATE', name: 'Certificate Programme', duration_value: 6, duration_unit: 'MONTHS', level_or_award: 'Certificate' },
];

const QUALIFICATION_TYPES = [
  { code: 'PLUS_TWO', name: 'Higher Secondary (Plus Two / Equivalent)', level: 'HIGHER_SECONDARY', result_format: 'SUBJECT_WISE' },
  { code: 'UG_DEGREE', name: 'Undergraduate Degree (B.A. / B.Sc. / B.Com. / Equivalent)', level: 'UNDERGRADUATE', result_format: 'SEMESTER_WISE' },
  { code: 'DIPLOMA', name: 'Recognised Diploma', level: 'DIPLOMA', result_format: 'CONSOLIDATED' },
  { code: 'PG_DEGREE', name: 'Postgraduate Degree', level: 'POSTGRADUATE', result_format: 'CONSOLIDATED' },
  { code: 'EQUIVALENT', name: 'Recognised Equivalent Qualification', level: 'OTHER', result_format: 'CONSOLIDATED' },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // 1. Seed Level 5.5 permissions & assign to admin roles
    for (const perm of LEVEL_5_5_PERMISSIONS) {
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

    const rolePerms = {
      SUPER_ADMIN: LEVEL_5_5_PERMISSIONS.map((p) => p.code),
      UNIVERSITY_ADMIN: LEVEL_5_5_PERMISSIONS.map((p) => p.code),
      SECTION_STAFF: [
        'admission_types.read',
        'programme_structures.read',
        'admission_cycles.read',
        'qualification_types.read',
        'stream_forms.read',
        'ranking_policies.read',
        'admission_context.switch',
      ],
    };

    for (const [roleCode, codes] of Object.entries(rolePerms)) {
      const roleId = roleMap.get(roleCode);
      if (!roleId) continue;
      for (const permCode of codes) {
        const permId = permMap.get(permCode);
        if (!permId) continue;
        const [exists] = await queryInterface.sequelize.query(
          'SELECT id FROM role_permissions WHERE role_id = :roleId AND permission_id = :permId LIMIT 1',
          { replacements: { roleId, permId } },
        );
        if (exists.length === 0) {
          await queryInterface.bulkInsert('role_permissions', [
            { role_id: roleId, permission_id: permId, assigned_at: now },
          ]);
        }
      }
    }

    // 2. Seed Admission Types
    for (const at of ADMISSION_TYPES) {
      const [exists] = await queryInterface.sequelize.query(
        'SELECT id FROM admission_types WHERE code = :code LIMIT 1',
        { replacements: { code: at.code } },
      );
      if (exists.length === 0) {
        await queryInterface.bulkInsert('admission_types', [
          { public_id: crypto.randomUUID(), ...at, is_active: true, created_at: now, updated_at: now },
        ]);
      }
    }

    // 3. Seed Programme Structures
    for (const ps of PROGRAMME_STRUCTURES) {
      const [exists] = await queryInterface.sequelize.query(
        'SELECT id FROM programme_structures WHERE code = :code LIMIT 1',
        { replacements: { code: ps.code } },
      );
      if (exists.length === 0) {
        await queryInterface.bulkInsert('programme_structures', [
          { public_id: crypto.randomUUID(), ...ps, is_active: true, created_at: now, updated_at: now },
        ]);
      }
    }

    // 4. Seed Qualification Types
    for (const qt of QUALIFICATION_TYPES) {
      const [exists] = await queryInterface.sequelize.query(
        'SELECT id FROM qualification_types WHERE code = :code LIMIT 1',
        { replacements: { code: qt.code } },
      );
      if (exists.length === 0) {
        await queryInterface.bulkInsert('qualification_types', [
          { public_id: crypto.randomUUID(), ...qt, is_active: true, created_at: now, updated_at: now },
        ]);
      }
    }

    // 5. Map Admission Types <-> Programme Structures & Qualification Types
    const [typeRows] = await queryInterface.sequelize.query('SELECT id, code FROM admission_types');
    const [structRows] = await queryInterface.sequelize.query('SELECT id, code FROM programme_structures');
    const [qualRows] = await queryInterface.sequelize.query('SELECT id, code FROM qualification_types');
    const typeMap = new Map(typeRows.map((r) => [r.code, r.id]));
    const structMap = new Map(structRows.map((r) => [r.code, r.id]));
    const qualMap = new Map(qualRows.map((r) => [r.code, r.id]));

    const typeStructPairs = [
      ['UG', 'FYUGP', true],
      ['UG', 'INTEGRATED', false],
      ['PG', 'SEMESTER', true],
      ['BED', 'SEMESTER', true],
      ['PG_DEPT', 'SEMESTER', true],
    ];
    for (const [tCode, sCode, isDef] of typeStructPairs) {
      const tid = typeMap.get(tCode);
      const sid = structMap.get(sCode);
      if (!tid || !sid) continue;
      const [exists] = await queryInterface.sequelize.query(
        'SELECT id FROM admission_type_programme_structures WHERE admission_type_id = :tid AND programme_structure_id = :sid LIMIT 1',
        { replacements: { tid, sid } },
      );
      if (exists.length === 0) {
        await queryInterface.bulkInsert('admission_type_programme_structures', [
          { admission_type_id: tid, programme_structure_id: sid, is_default: isDef, created_at: now },
        ]);
      }
    }

    const typeQualPairs = [
      ['UG', 'PLUS_TWO', true, 1],
      ['UG', 'DIPLOMA', false, 2],
      ['UG', 'EQUIVALENT', false, 3],
      ['PG', 'UG_DEGREE', true, 1],
      ['BED', 'UG_DEGREE', true, 1],
      ['BED', 'PG_DEGREE', false, 2],
      ['PG_DEPT', 'UG_DEGREE', true, 1],
    ];
    for (const [tCode, qCode, isMand, order] of typeQualPairs) {
      const tid = typeMap.get(tCode);
      const qid = qualMap.get(qCode);
      if (!tid || !qid) continue;
      const [exists] = await queryInterface.sequelize.query(
        'SELECT id FROM admission_type_qualifications WHERE admission_type_id = :tid AND qualification_type_id = :qid LIMIT 1',
        { replacements: { tid, qid } },
      );
      if (exists.length === 0) {
        await queryInterface.bulkInsert('admission_type_qualifications', [
          { admission_type_id: tid, qualification_type_id: qid, is_mandatory: isMand, display_order: order, created_at: now },
        ]);
      }
    }

    // 6. Safely backfill existing UG records where admission_type_id IS NULL (never touches PG/BED/PG_DEPT)
    const ugTypeId = typeMap.get('UG');
    const fyugpStructId = structMap.get('FYUGP');
    if (ugTypeId) {
      await queryInterface.sequelize.query(
        'UPDATE applications SET admission_type_id = :ugTypeId WHERE admission_type_id IS NULL',
        { replacements: { ugTypeId } },
      );
      await queryInterface.sequelize.query(
        'UPDATE course_eligibility_rules SET admission_type_id = :ugTypeId WHERE admission_type_id IS NULL',
        { replacements: { ugTypeId } },
      );
      await queryInterface.sequelize.query(
        'UPDATE course_index_rules SET admission_type_id = :ugTypeId WHERE admission_type_id IS NULL',
        { replacements: { ugTypeId } },
      );
      await queryInterface.sequelize.query(
        'UPDATE application_course_evaluations SET admission_type_id = :ugTypeId WHERE admission_type_id IS NULL',
        { replacements: { ugTypeId } },
      );
      if (fyugpStructId) {
        await queryInterface.sequelize.query(
          'UPDATE college_course_offerings SET admission_type_id = :ugTypeId, programme_structure_id = :fyugpStructId WHERE admission_type_id IS NULL',
          { replacements: { ugTypeId, fyugpStructId } },
        );
      }
    }
  },

  async down(queryInterface) {
    const codes = LEVEL_5_5_PERMISSIONS.map((p) => p.code);
    await queryInterface.sequelize.query(
      'DELETE rp FROM role_permissions rp INNER JOIN permissions p ON p.id = rp.permission_id WHERE p.code IN (:codes)',
      { replacements: { codes } },
    );
    await queryInterface.bulkDelete('permissions', { code: codes });
  },
};
