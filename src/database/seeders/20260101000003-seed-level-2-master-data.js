'use strict';

const crypto = require('crypto');

const LEVEL_2_3_PERMISSIONS = [
  // Level 2
  { code: 'university_profile.read', name: 'View University Profile', module: 'university_profile', action: 'read' },
  { code: 'university_profile.update', name: 'Update University Profile', module: 'university_profile', action: 'update' },
  { code: 'colleges.read', name: 'View Colleges', module: 'colleges', action: 'read' },
  { code: 'colleges.create', name: 'Create Colleges', module: 'colleges', action: 'create' },
  { code: 'colleges.update', name: 'Update Colleges', module: 'colleges', action: 'update' },
  { code: 'colleges.change_status', name: 'Change College Status', module: 'colleges', action: 'change_status' },
  { code: 'college_types.manage', name: 'Manage College Types', module: 'college_types', action: 'manage' },
  { code: 'management_types.manage', name: 'Manage Management Types', module: 'management_types', action: 'manage' },
  { code: 'programme_categories.manage', name: 'Manage Programme Categories', module: 'programme_categories', action: 'manage' },
  { code: 'courses.read', name: 'View Courses/Programmes', module: 'courses', action: 'read' },
  { code: 'courses.create', name: 'Create Courses/Programmes', module: 'courses', action: 'create' },
  { code: 'courses.update', name: 'Update Courses/Programmes', module: 'courses', action: 'update' },
  { code: 'courses.change_status', name: 'Change Course Status', module: 'courses', action: 'change_status' },
  { code: 'college_course_offerings.read', name: 'View College-Course Offerings', module: 'college_course_offerings', action: 'read' },
  { code: 'college_course_offerings.create', name: 'Create College-Course Offerings', module: 'college_course_offerings', action: 'create' },
  { code: 'college_course_offerings.update', name: 'Update College-Course Offerings', module: 'college_course_offerings', action: 'update' },
  { code: 'affiliations.read', name: 'View Affiliations', module: 'affiliations', action: 'read' },
  { code: 'affiliations.create', name: 'Create Affiliations', module: 'affiliations', action: 'create' },
  { code: 'affiliations.update', name: 'Update Affiliations', module: 'affiliations', action: 'update' },
  { code: 'affiliations.verify', name: 'Verify Affiliations', module: 'affiliations', action: 'verify' },
  { code: 'course_intakes.read', name: 'View Sanctioned Intakes', module: 'course_intakes', action: 'read' },
  { code: 'course_intakes.create', name: 'Create Intake Records', module: 'course_intakes', action: 'create' },
  { code: 'course_intakes.update', name: 'Update Draft Intake Records', module: 'course_intakes', action: 'update' },
  { code: 'course_intakes.submit', name: 'Submit Intake for Verification', module: 'course_intakes', action: 'submit' },
  { code: 'course_intakes.verify', name: 'Verify Intake Records', module: 'course_intakes', action: 'verify' },
  { code: 'course_intakes.approve', name: 'Approve Intake Records', module: 'course_intakes', action: 'approve' },
  { code: 'course_intakes.reject', name: 'Reject Intake Records', module: 'course_intakes', action: 'reject' },
  { code: 'course_intakes.amend', name: 'Amend Approved Intake Records', module: 'course_intakes', action: 'amend' },
  { code: 'college_users.assign', name: 'Assign Staff to Colleges', module: 'college_users', action: 'assign' },
  { code: 'eligibility_profiles.read', name: 'View Course Eligibility Profiles', module: 'eligibility_profiles', action: 'read' },
  { code: 'eligibility_profiles.update', name: 'Update Course Eligibility Profiles', module: 'eligibility_profiles', action: 'update' },
  { code: 'master_data.import', name: 'Import Master Data', module: 'master_data', action: 'import' },
  { code: 'master_data.export', name: 'Export Master Data', module: 'master_data', action: 'export' },

  // Level 3
  { code: 'education_boards.read', name: 'View Education Boards', module: 'education_boards', action: 'read' },
  { code: 'education_boards.create', name: 'Create Education Boards', module: 'education_boards', action: 'create' },
  { code: 'education_boards.update', name: 'Update Education Boards', module: 'education_boards', action: 'update' },
  { code: 'education_boards.change_status', name: 'Change Education Board Status', module: 'education_boards', action: 'change_status' },
  { code: 'examination_schemes.read', name: 'View Examination Schemes', module: 'examination_schemes', action: 'read' },
  { code: 'examination_schemes.create', name: 'Create Examination Schemes', module: 'examination_schemes', action: 'create' },
  { code: 'examination_schemes.update', name: 'Update Examination Schemes', module: 'examination_schemes', action: 'update' },
  { code: 'examination_schemes.submit', name: 'Submit Examination Schemes', module: 'examination_schemes', action: 'submit' },
  { code: 'examination_schemes.approve', name: 'Approve Examination Schemes', module: 'examination_schemes', action: 'approve' },
  { code: 'examination_schemes.activate', name: 'Activate Examination Schemes', module: 'examination_schemes', action: 'activate' },
  { code: 'examination_schemes.retire', name: 'Retire Examination Schemes', module: 'examination_schemes', action: 'retire' },
  { code: 'academic_streams.read', name: 'View Academic Streams', module: 'academic_streams', action: 'read' },
  { code: 'academic_streams.manage', name: 'Manage Academic Streams', module: 'academic_streams', action: 'manage' },
  { code: 'board_streams.read', name: 'View Board-Stream Mappings', module: 'board_streams', action: 'read' },
  { code: 'board_streams.manage', name: 'Manage Board-Stream Mappings', module: 'board_streams', action: 'manage' },
  { code: 'academic_subjects.read', name: 'View Academic Subjects', module: 'academic_subjects', action: 'read' },
  { code: 'academic_subjects.manage', name: 'Manage Academic Subjects', module: 'academic_subjects', action: 'manage' },
  { code: 'board_stream_subjects.read', name: 'View Board-Stream Subject Mappings', module: 'board_stream_subjects', action: 'read' },
  { code: 'board_stream_subjects.manage', name: 'Manage Board-Stream Subject Mappings', module: 'board_stream_subjects', action: 'manage' },
  { code: 'subject_combination_rules.read', name: 'View Subject Combination Rules', module: 'subject_combination_rules', action: 'read' },
  { code: 'subject_combination_rules.manage', name: 'Manage Subject Combination Rules', module: 'subject_combination_rules', action: 'manage' },
  { code: 'grade_conversion_rules.read', name: 'View Grade Conversion Rules', module: 'grade_conversion_rules', action: 'read' },
  { code: 'grade_conversion_rules.manage', name: 'Manage Grade Conversion Rules', module: 'grade_conversion_rules', action: 'manage' },
  { code: 'admission_config.read_public', name: 'Read Public Admission Configuration', module: 'admission_config', action: 'read_public' },
  { code: 'admission_config.import', name: 'Import Admission Configuration', module: 'admission_config', action: 'import' },
  { code: 'admission_config.export', name: 'Export Admission Configuration', module: 'admission_config', action: 'export' },
];

const ROLE_ASSIGNMENTS = {
  SUPER_ADMIN: LEVEL_2_3_PERMISSIONS.map((p) => p.code),
  UNIVERSITY_ADMIN: LEVEL_2_3_PERMISSIONS.map((p) => p.code),
  SECTION_STAFF: [
    'university_profile.read',
    'colleges.read',
    'courses.read',
    'college_course_offerings.read',
    'affiliations.read',
    'course_intakes.read',
    'course_intakes.verify',
    'eligibility_profiles.read',
    'education_boards.read',
    'examination_schemes.read',
    'academic_streams.read',
    'board_streams.read',
    'academic_subjects.read',
    'board_stream_subjects.read',
    'subject_combination_rules.read',
    'grade_conversion_rules.read',
    'admission_config.read_public',
  ],
  COLLEGE_ADMIN: [
    'colleges.read',
    'courses.read',
    'college_course_offerings.read',
    'affiliations.read',
    'course_intakes.read',
    'course_intakes.create',
    'course_intakes.update',
    'course_intakes.submit',
    'admission_config.read_public',
  ],
  COLLEGE_STAFF: [
    'colleges.read',
    'courses.read',
    'college_course_offerings.read',
    'affiliations.read',
    'course_intakes.read',
  ],
  STUDENT: ['admission_config.read_public'],
};

const COLLEGE_TYPES = [
  { code: 'GOVERNMENT', name: 'Government College', description: 'State government-run affiliated college.' },
  { code: 'AIDED', name: 'Aided College', description: 'Government-aided private management college.' },
  { code: 'UNAIDED', name: 'Unaided / Self-Financing College', description: 'Self-financing affiliated college.' },
  { code: 'GOVT_EDU_INST', name: 'Government Educational Institution', description: 'Government educational institution / IHRD / CAPE centre.' },
];

const MANAGEMENT_TYPES = [
  { code: 'STATE_GOVT', name: 'State Government', description: 'Managed by Government of Kerala.' },
  { code: 'PRIVATE_TRUST', name: 'Private Trust / Society', description: 'Managed by registered educational trust or society.' },
  { code: 'CORPORATE_EDU', name: 'Corporate Educational Agency', description: 'Managed by a corporate educational agency.' },
  { code: 'QUASI_GOVT', name: 'Quasi-Government / Autonomous Agency', description: 'Managed by IHRD, CAPE, or similar agency.' },
];

const MINORITY_TYPES = [
  { code: 'MUSLIM', name: 'Muslim Minority', description: 'Recognised Muslim minority educational institution.' },
  { code: 'CHRISTIAN', name: 'Christian Minority', description: 'Recognised Christian minority educational institution.' },
  { code: 'OTHER_MINORITY', name: 'Other Recognised Minority', description: 'Other officially recognised minority classification.' },
];

const PROGRAMME_CATEGORIES = [
  { code: 'SCIENCE', name: 'Science', description: 'Natural, physical, mathematical, and life sciences.' },
  { code: 'COMMERCE', name: 'Commerce', description: 'Commerce, accounting, finance, and business studies.' },
  { code: 'HUMANITIES', name: 'Humanities / Social Science', description: 'Arts, economics, history, political science, sociology.' },
  { code: 'LANGUAGES', name: 'Languages', description: 'English, Malayalam, Hindi, Arabic, Sanskrit, and other languages.' },
  { code: 'COMPUTER_TECH', name: 'Computer / Technology', description: 'Computer Science, BCA, IT, and electronics.' },
  { code: 'TOURISM_MGMT', name: 'Tourism / Management', description: 'BBA, BTTM, and hospitality management.' },
  { code: 'FINE_ARTS', name: 'Fine Arts / Performing Arts', description: 'Music, visual arts, and performing arts.' },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // 1. Seed Level 2 & 3 permissions
    for (const perm of LEVEL_2_3_PERMISSIONS) {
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

    // 2. Seed single University Profile
    const [existingUni] = await queryInterface.sequelize.query(
      'SELECT id FROM university_profiles LIMIT 1',
    );
    if (existingUni.length === 0) {
      await queryInterface.bulkInsert('university_profiles', [
        {
          public_id: crypto.randomUUID(),
          university_name: 'Kannur University',
          short_name: 'KU',
          university_code: 'KU-KERALA',
          address_line_1: 'Thavakkara Civil Station P.O.',
          address_line_2: 'Kannur',
          district: 'Kannur',
          state: 'Kerala',
          country: 'India',
          pin_code: '670002',
          official_email: 'registrar@kannuruniversity.ac.in',
          official_phone: '+91-497-2715185',
          website: 'https://www.kannuruniversity.ac.in',
          logo_file_reference: '/assets/ku-crest.svg',
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);
    }

    // 3. Seed lookup tables
    const seedLookup = async (table, rows) => {
      for (const row of rows) {
        const [existing] = await queryInterface.sequelize.query(
          `SELECT id FROM ${table} WHERE code = :code LIMIT 1`,
          { replacements: { code: row.code } },
        );
        if (existing.length === 0) {
          await queryInterface.bulkInsert(table, [
            {
              public_id: crypto.randomUUID(),
              code: row.code,
              name: row.name,
              description: row.description,
              is_active: true,
              created_at: now,
              updated_at: now,
            },
          ]);
        }
      }
    };

    await seedLookup('college_types', COLLEGE_TYPES);
    await seedLookup('management_types', MANAGEMENT_TYPES);
    await seedLookup('minority_types', MINORITY_TYPES);
    await seedLookup('programme_categories', PROGRAMME_CATEGORIES);
  },

  async down(queryInterface) {
    const codes = LEVEL_2_3_PERMISSIONS.map((p) => p.code);
    await queryInterface.sequelize.query(
      'DELETE rp FROM role_permissions rp INNER JOIN permissions p ON p.id = rp.permission_id WHERE p.code IN (:codes)',
      { replacements: { codes } },
    );
    await queryInterface.bulkDelete('permissions', { code: codes });
  },
};
