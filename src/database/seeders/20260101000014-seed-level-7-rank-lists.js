'use strict';
const crypto = require('crypto');

const LEVEL_7_PERMISSIONS = [
  ['rank_list.policy.view', 'View rank list policies and tie-break rules', 'rank_lists'],
  ['rank_list.policy.create', 'Create rank list policy sets and versions', 'rank_lists'],
  ['rank_list.policy.update', 'Update draft rank list policy versions', 'rank_lists'],
  ['rank_list.policy.submit', 'Submit rank list policy versions for approval', 'rank_lists'],
  ['rank_list.policy.approve', 'Approve submitted rank list policy versions', 'rank_lists'],
  ['rank_list.policy.publish', 'Publish approved rank list policy versions', 'rank_lists'],
  ['rank_list.generate.preview', 'Generate preview rank list batches', 'rank_lists'],
  ['rank_list.generate.official', 'Generate official rank list batches', 'rank_lists'],
  ['rank_list.view', 'View generated rank lists and validation reports', 'rank_lists'],
  ['rank_list.view_candidate_details', 'View candidate tie-break and claim snapshots in rank lists', 'rank_lists'],
  ['rank_list.validate', 'Validate rank list batches', 'rank_lists'],
  ['rank_list.submit', 'Submit rank list batches for approval', 'rank_lists'],
  ['rank_list.approve', 'Approve submitted rank list batches', 'rank_lists'],
  ['rank_list.reject', 'Reject or return rank list batches for correction', 'rank_lists'],
  ['rank_list.publish', 'Publish approved rank list batches', 'rank_lists'],
  ['rank_list.correction.request', 'Request rank list entry corrections', 'rank_lists'],
  ['rank_list.correction.approve', 'Approve or reject rank list correction requests', 'rank_lists'],
  ['rank_list.export', 'Export rank lists to CSV/reports', 'rank_lists'],
  ['rank_list.student.view', 'View own published rank positions', 'rank_lists'],
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // 1. Seed Level 7 permissions idempotently
    for (const [code, name, moduleName] of LEVEL_7_PERMISSIONS) {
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
      { replacements: [LEVEL_7_PERMISSIONS.map((p) => p[0])] },
    );

    for (const role of roles) {
      for (const perm of perms) {
        const allow =
          role.code === 'SUPER_ADMIN' ||
          role.code === 'UNIVERSITY_ADMIN' ||
          (role.code === 'SECTION_STAFF' &&
            [
              'rank_list.policy.view',
              'rank_list.generate.preview',
              'rank_list.view',
              'rank_list.view_candidate_details',
              'rank_list.validate',
              'rank_list.submit',
              'rank_list.correction.request',
              'rank_list.export',
            ].includes(perm.code)) ||
          (role.code === 'STUDENT' && perm.code === 'rank_list.student.view');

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

    // 2. Seed one DRAFT UG Ranking Policy Set template (never auto-published, never copied to PG/BED/PG_DEPT)
    const [ugRows] = await queryInterface.sequelize.query(
      "SELECT id FROM admission_types WHERE code = 'UG' LIMIT 1",
    );
    const [yearRows] = await queryInterface.sequelize.query(
      'SELECT id FROM academic_years ORDER BY is_current DESC, id DESC LIMIT 1',
    );
    if (ugRows.length === 0 || yearRows.length === 0) return;

    const ugId = ugRows[0].id;
    const academicYearId = yearRows[0].id;

    const [existingSet] = await queryInterface.sequelize.query(
      "SELECT id FROM rank_list_policy_sets WHERE code = 'UG-FYUGP-RANK-2025' LIMIT 1",
    );
    if (existingSet.length > 0) return;

    await queryInterface.bulkInsert('rank_list_policy_sets', [
      {
        public_id: crypto.randomUUID(),
        code: 'UG-FYUGP-RANK-2025',
        name: 'UG FYUGP General & Category Rank List Policy (2025–26 Draft)',
        description:
          'Configurable UG ranking policy: Final Index DESC, Concerned Subject Marks DESC, English Marks DESC, Date of Birth ASC (older first).',
        admission_type_id: ugId,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);
    const [[setRow]] = await queryInterface.sequelize.query(
      "SELECT id FROM rank_list_policy_sets WHERE code = 'UG-FYUGP-RANK-2025' LIMIT 1",
    );

    await queryInterface.bulkInsert('rank_list_policy_versions', [
      {
        public_id: crypto.randomUUID(),
        rank_list_policy_set_id: setRow.id,
        version_number: 1,
        admission_type_id: ugId,
        admission_cycle_id: null,
        academic_year_id: academicYearId,
        ranking_scope: 'COURSE_ACROSS_COLLEGES',
        include_reserved_in_general: true,
        require_published_seat_matrix: true,
        allow_provisional_claims: true,
        final_tie_policy: 'SAME_RANK',
        allow_student_self_view: true,
        show_score_in_public_list: true,
        source_reference: 'KU FYUGP Prospectus 2025–26 (Draft — Confirm before publication)',
        status: 'DRAFT',
        created_at: now,
        updated_at: now,
      },
    ]);
    const [[verRow]] = await queryInterface.sequelize.query(
      'SELECT id FROM rank_list_policy_versions WHERE rank_list_policy_set_id = ? AND version_number = 1 LIMIT 1',
      { replacements: [setRow.id] },
    );

    // Tie-break sequence (editable in draft)
    const tieRules = [
      [1, 'CONCERNED_SUBJECT_MARKS', 'DESC'],
      [2, 'ENGLISH_MARKS', 'DESC'],
      [3, 'DATE_OF_BIRTH', 'ASC'],
    ];
    for (const [sequence, fieldCode, sortDirection] of tieRules) {
      await queryInterface.bulkInsert('rank_list_tie_break_rules', [
        {
          public_id: crypto.randomUUID(),
          rank_list_policy_version_id: verRow.id,
          sequence,
          field_code: fieldCode,
          sort_direction: sortDirection,
          null_handling: 'NULLS_LAST',
          source_reference: 'KU FYUGP Prospectus 2025–26 Tie-Breaking Clause',
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);
    }

    // Standard UG Category Rank Lists
    const [catRows] = await queryInterface.sequelize.query(
      "SELECT id, code, name FROM reservation_categories WHERE code IN ('SC','ST','SEBC','ETB','MU','LC','OBX','OBH','EWS','OEC','PWBD','SPORTS','TRANSGENDER')",
    );
    let order = 1;
    for (const cat of catRows) {
      const listType = ['ETB', 'MU', 'LC', 'OBX', 'OBH'].includes(cat.code)
        ? 'SUBCATEGORY'
        : ['PWBD', 'SPORTS', 'TRANSGENDER'].includes(cat.code)
          ? 'SPECIAL'
          : 'CATEGORY';
      await queryInterface.bulkInsert('rank_list_policy_categories', [
        {
          public_id: crypto.randomUUID(),
          rank_list_policy_version_id: verRow.id,
          reservation_category_id: cat.id,
          list_code: `UG_${cat.code}`,
          list_name: `${cat.name} Rank List`,
          list_type: listType,
          require_verified_claim: false,
          display_order: order++,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);
    }
  },

  async down() {
    // Non-destructive rollback
  },
};
