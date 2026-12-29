'use strict';
const crypto = require('crypto');

const LEVEL_6_PERMISSIONS = [
  ['reservation.policy.view', 'View reservation policies and versions', 'reservation'],
  ['reservation.policy.create', 'Create reservation policy sets and versions', 'reservation'],
  ['reservation.policy.update', 'Update draft reservation policy versions', 'reservation'],
  ['reservation.policy.submit', 'Submit reservation policy versions for approval', 'reservation'],
  ['reservation.policy.approve', 'Approve submitted reservation policy versions', 'reservation'],
  ['reservation.policy.publish', 'Publish approved reservation policy versions', 'reservation'],
  ['reservation.category.manage', 'Manage reservation categories and subcategories', 'reservation'],
  ['reservation.conversion.manage', 'Configure vacancy conversion chains', 'reservation'],
  ['reservation.additional_seats.manage', 'Configure over-and-above additional seat rules', 'reservation'],
  ['seat_matrix.generate', 'Generate seat matrix previews and official batches', 'seat_matrix'],
  ['seat_matrix.view', 'View generated seat matrices and breakdowns', 'seat_matrix'],
  ['seat_matrix.validate', 'Validate seat matrix batches', 'seat_matrix'],
  ['seat_matrix.submit', 'Submit seat matrix batches for approval', 'seat_matrix'],
  ['seat_matrix.approve', 'Approve seat matrix batches', 'seat_matrix'],
  ['seat_matrix.publish', 'Publish approved seat matrices for Level 7', 'seat_matrix'],
  ['seat_matrix.adjust.request', 'Request controlled manual seat matrix adjustments', 'seat_matrix'],
  ['seat_matrix.adjust.approve', 'Approve or reject manual seat matrix adjustments', 'seat_matrix'],
  ['seat_matrix.export', 'Export seat matrix reports', 'seat_matrix'],
  ['seat_matrix.college.view', 'View published seat matrices for assigned college', 'seat_matrix'],
  ['seat_matrix.college.acknowledge', 'Acknowledge or report discrepancy on published matrix', 'seat_matrix'],
  ['seat_matrix.department.view', 'View published seat matrices for university department', 'seat_matrix'],
];

const EXTRA_CATEGORIES = [
  ['OPEN', 'Open Merit', 'OPEN', 'REGULAR', 1],
  ['MANAGEMENT', 'Management Quota', 'MANAGEMENT', 'REGULAR', 20],
  ['COMMUNITY', 'Community Quota', 'COMMUNITY', 'REGULAR', 21],
  ['OEC', 'Other Eligible Communities (OEC)', 'SOCIAL', 'REGULAR', 22],
  ['PWBD', 'Persons with Benchmark Disabilities (PwBD)', 'DISABILITY', 'ADDITIONAL', 30],
  ['SPORTS', 'Sports Quota', 'SPECIAL', 'ADDITIONAL', 31],
  ['TRANSGENDER', 'Transgender Additional Seat', 'SPECIAL', 'ADDITIONAL', 32],
  ['CHILDRENS_HOME', 'Children’s Home Residents', 'SPECIAL', 'ADDITIONAL', 33],
  ['ISLAND_NOMINEE', 'Lakshadweep / A&N Island Nominees', 'SPECIAL', 'ADDITIONAL', 34],
  ['JK_SPECIAL', 'Jammu & Kashmir Special Provision', 'SPECIAL', 'ADDITIONAL', 35],
  ['LINGUISTIC_MINORITY', 'Linguistic Minority Provision', 'COMMUNITY', 'ADDITIONAL', 36],
  ['ARMED_FORCES', 'Armed Forces Special Seats', 'SPECIAL', 'ADDITIONAL', 37],
  ['STRIFE_AFFECTED', 'Strife-Affected Applicants', 'SPECIAL', 'ADDITIONAL', 38],
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // 1. Seed Level 6 permissions idempotently
    for (const [code, name, moduleName] of LEVEL_6_PERMISSIONS) {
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

    // Grant all Level 6 permissions to SUPER_ADMIN & UNIVERSITY_ADMIN; read/ack to COLLEGE_ADMIN/STAFF
    const [roles] = await queryInterface.sequelize.query(
      "SELECT id, code FROM roles WHERE code IN ('SUPER_ADMIN','UNIVERSITY_ADMIN','SECTION_STAFF','COLLEGE_ADMIN','COLLEGE_STAFF')",
    );
    const [perms] = await queryInterface.sequelize.query(
      'SELECT id, code FROM permissions WHERE code IN (?)',
      { replacements: [LEVEL_6_PERMISSIONS.map((p) => p[0])] },
    );

    for (const role of roles) {
      for (const perm of perms) {
        const allow =
          role.code === 'SUPER_ADMIN' ||
          role.code === 'UNIVERSITY_ADMIN' ||
          (role.code === 'SECTION_STAFF' &&
            [
              'reservation.policy.view',
              'reservation.policy.create',
              'reservation.policy.update',
              'reservation.policy.submit',
              'seat_matrix.view',
              'seat_matrix.generate',
              'seat_matrix.validate',
              'seat_matrix.submit',
              'seat_matrix.adjust.request',
            ].includes(perm.code)) ||
          ((role.code === 'COLLEGE_ADMIN' || role.code === 'COLLEGE_STAFF') &&
            ['seat_matrix.college.view', 'seat_matrix.college.acknowledge'].includes(perm.code));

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

    // 2. Ensure reusable reservation categories exist
    for (const [code, name, categoryType, seatTypeDefault, displayOrder] of EXTRA_CATEGORIES) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM reservation_categories WHERE code = ? LIMIT 1',
        { replacements: [code] },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('reservation_categories', [
          {
            public_id: crypto.randomUUID(),
            code,
            name,
            rank_list_name: name,
            parent_id: null,
            display_order: displayOrder,
            is_active: true,
            category_type: categoryType,
            seat_type_default: seatTypeDefault,
            created_at: now,
            updated_at: now,
          },
        ]);
      } else {
        await queryInterface.sequelize.query(
          'UPDATE reservation_categories SET category_type = ?, seat_type_default = ? WHERE id = ?',
          { replacements: [categoryType, seatTypeDefault, existing[0].id] },
        );
      }
    }

    // Update EWS default seat type if present
    await queryInterface.sequelize.query(
      "UPDATE reservation_categories SET category_type = 'ECONOMIC', seat_type_default = 'ADDITIONAL' WHERE code = 'EWS'",
    );

    // 3. Seed verified 2025-26 UG/FYUGP DRAFT policies ONLY (never PG/BED/PG_DEPT, never auto-published)
    const [ugRows] = await queryInterface.sequelize.query(
      "SELECT id FROM admission_types WHERE code = 'UG' LIMIT 1",
    );
    const [yearRows] = await queryInterface.sequelize.query(
      'SELECT id FROM academic_years ORDER BY is_current DESC, id DESC LIMIT 1',
    );
    if (ugRows.length === 0 || yearRows.length === 0) {
      return;
    }

    const ugId = ugRows[0].id;
    const academicYearId = yearRows[0].id;

    const [catRows] = await queryInterface.sequelize.query(
      'SELECT id, code FROM reservation_categories',
    );
    const catByCode = new Map(catRows.map((r) => [r.code, r.id]));

    const [ctRows] = await queryInterface.sequelize.query(
      'SELECT id, code FROM college_types',
    );
    const collegeTypeByCode = new Map(ctRows.map((r) => [r.code.toUpperCase(), r.id]));

    // Helper to seed a DRAFT policy set + version idempotently
    const seedDraftPolicy = async ({
      code,
      name,
      description,
      sourceReference,
      collegeTypeCode,
      district,
      pools,
      additionalRules,
      conversions,
    }) => {
      const [existingSet] = await queryInterface.sequelize.query(
        'SELECT id FROM reservation_policy_sets WHERE code = ? LIMIT 1',
        { replacements: [code] },
      );
      if (existingSet.length > 0) return;

      await queryInterface.bulkInsert('reservation_policy_sets', [
        {
          public_id: crypto.randomUUID(),
          code,
          name,
          description,
          admission_type_id: ugId,
          scope_level: 'INSTITUTION_CLASSIFICATION',
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);
      const [[setRow]] = await queryInterface.sequelize.query(
        'SELECT id FROM reservation_policy_sets WHERE code = ? LIMIT 1',
        { replacements: [code] },
      );

      await queryInterface.bulkInsert('reservation_policy_versions', [
        {
          public_id: crypto.randomUUID(),
          reservation_policy_set_id: setRow.id,
          version_number: 1,
          admission_type_id: ugId,
          admission_cycle_id: null,
          academic_year_id: academicYearId,
          rounding_method: 'UNCONFIGURED',
          rounding_config: JSON.stringify({
            note: 'Awaiting official university confirmation of fractional-seat rounding & remainder order.',
          }),
          status: 'DRAFT',
          source_reference: sourceReference,
          policy_notes: 'Seeded in DRAFT status from FYUGP 2025-26 Prospectus. Confirm rounding before publishing.',
          created_at: now,
          updated_at: now,
        },
      ]);
      const [[verRow]] = await queryInterface.sequelize.query(
        'SELECT id FROM reservation_policy_versions WHERE reservation_policy_set_id = ? AND version_number = 1 LIMIT 1',
        { replacements: [setRow.id] },
      );

      // Applicability
      await queryInterface.bulkInsert('reservation_policy_applicability', [
        {
          public_id: crypto.randomUUID(),
          reservation_policy_version_id: verRow.id,
          college_type_id: collegeTypeCode ? collegeTypeByCode.get(collegeTypeCode) ?? null : null,
          district: district || null,
          priority_rank: district ? 50 : 100,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);

      // Pools & Allocations
      for (let i = 0; i < pools.length; i++) {
        const p = pools[i];
        await queryInterface.bulkInsert('reservation_policy_pools', [
          {
            public_id: crypto.randomUUID(),
            reservation_policy_version_id: verRow.id,
            pool_code: p.poolCode,
            pool_name: p.poolName,
            pool_type: p.poolType,
            seat_scope: 'WITHIN_SANCTIONED',
            base_calculation_scope: p.baseCalculationScope || 'SANCTIONED_INTAKE',
            base_percentage: p.basePercentage,
            sequence: i + 1,
            is_additional: false,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
        const [[poolRow]] = await queryInterface.sequelize.query(
          'SELECT id FROM reservation_policy_pools WHERE reservation_policy_version_id = ? AND pool_code = ? LIMIT 1',
          { replacements: [verRow.id, p.poolCode] },
        );

        for (let j = 0; j < p.allocations.length; j++) {
          const a = p.allocations[j];
          const catId = catByCode.get(a.categoryCode);
          if (!catId) continue;
          const subId = a.subcategoryCode ? catByCode.get(a.subcategoryCode) ?? null : null;
          await queryInterface.bulkInsert('reservation_pool_allocations', [
            {
              public_id: crypto.randomUUID(),
              reservation_policy_pool_id: poolRow.id,
              reservation_category_id: catId,
              reservation_subcategory_id: subId,
              allocation_method: a.method || 'PERCENTAGE',
              allocation_value: a.value,
              percentage_base: a.percentageBase || 'SANCTIONED_INTAKE',
              priority_order: j + 1,
              is_active: true,
              created_at: now,
              updated_at: now,
            },
          ]);
        }
      }

      // Additional seat rules
      for (let k = 0; k < (additionalRules || []).length; k++) {
        const r = additionalRules[k];
        const catId = catByCode.get(r.categoryCode);
        if (!catId) continue;
        await queryInterface.bulkInsert('additional_seat_rules', [
          {
            public_id: crypto.randomUUID(),
            reservation_policy_version_id: verRow.id,
            code: r.code,
            name: r.name,
            reservation_category_id: catId,
            seat_basis: r.seatBasis,
            seat_value: r.seatValue,
            calculation_base: r.seatBasis === 'PERCENTAGE' ? 'SANCTIONED_INTAKE' : 'FIXED',
            unit_scope: r.unitScope || 'PER_PROGRAMME',
            is_reassignable: false,
            requires_university_approval: Boolean(r.requiresApproval),
            priority_order: k + 1,
            source_reference: r.sourceReference || sourceReference,
            notes: r.notes || null,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }

      // Conversion rules
      for (let m = 0; m < (conversions || []).length; m++) {
        const c = conversions[m];
        const srcId = catByCode.get(c.source);
        const tgtId = catByCode.get(c.target);
        if (!srcId || !tgtId) continue;
        await queryInterface.bulkInsert('reservation_conversion_rules', [
          {
            public_id: crypto.randomUUID(),
            reservation_policy_version_id: verRow.id,
            source_category_id: srcId,
            target_category_id: tgtId,
            conversion_sequence: m + 1,
            conversion_condition: c.condition || null,
            requires_special_allotment: Boolean(c.specialAllotment),
            requires_public_notification: Boolean(c.publicNotification),
            effective_stage: 'ALLOTMENT_VACANCY',
            is_active: true,
            source_reference: sourceReference,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    };

    const standardAdditionalRules = [
      {
        code: 'EWS_10_ADDL',
        name: 'Economically Weaker Sections (10% Additional)',
        categoryCode: 'EWS',
        seatBasis: 'PERCENTAGE',
        seatValue: 10,
        unitScope: 'PER_PROGRAMME',
        notes: 'Subject to Government Orders and zero additional financial commitment.',
      },
      {
        code: 'PWBD_5_ADDL',
        name: 'Persons with Benchmark Disabilities (5% Additional)',
        categoryCode: 'PWBD',
        seatBasis: 'PERCENTAGE',
        seatValue: 5,
        unitScope: 'PER_PROGRAMME',
        notes: 'Confirm interaction with up-to-3 specified disability-group seats before publication.',
      },
      {
        code: 'TRANSGENDER_2_ADDL',
        name: 'Transgender Additional Seats (2 per Programme)',
        categoryCode: 'TRANSGENDER',
        seatBasis: 'FIXED_COUNT',
        seatValue: 2,
        unitScope: 'PER_PROGRAMME',
      },
      {
        code: 'SPORTS_2_ADDL',
        name: 'Sports Quota (2 per UG Programme)',
        categoryCode: 'SPORTS',
        seatBasis: 'FIXED_COUNT',
        seatValue: 2,
        unitScope: 'PER_PROGRAMME',
        requiresApproval: true,
      },
    ];

    const govtConversionChain = [
      { source: 'SC', target: 'ST', condition: 'Mutual SC/ST swap first' },
      { source: 'ST', target: 'SC', condition: 'Mutual ST/SC swap first' },
      {
        source: 'SC',
        target: 'OEC',
        condition: 'After separate University SC/ST allotment & public notification',
        specialAllotment: true,
        publicNotification: true,
      },
      { source: 'OEC', target: 'SEBC', condition: 'If OEC candidates exhausted' },
      { source: 'SEBC', target: 'OPEN', condition: 'After inter-SEBC merit consideration' },
    ];

    // 3A. Government College General (2025-26 UG DRAFT)
    await seedDraftPolicy({
      code: 'UG-GOVT-GEN-2025',
      name: 'UG Government Colleges — General Mandatory Reservation (2025–26 Draft)',
      description: 'Open 60%, SEBC 20% (ETB 8, MU 7, LC 1, OBX 1, OBH 3), SC 15%, ST 5% + Additional pools.',
      sourceReference: 'KU FYUGP Prospectus 2025–26, Mandatory Reservation (Government Colleges)',
      collegeTypeCode: 'GOVERNMENT',
      district: null,
      pools: [
        {
          poolCode: 'OPEN',
          poolName: 'Open Merit Quota',
          poolType: 'OPEN_MERIT',
          basePercentage: 60,
          allocations: [{ categoryCode: 'OPEN', value: 60 }],
        },
        {
          poolCode: 'SEBC',
          poolName: 'SEBC Reservation Pool (20%)',
          poolType: 'SOCIAL_RESERVATION',
          basePercentage: 20,
          allocations: [
            { categoryCode: 'SEBC', subcategoryCode: 'ETB', value: 8 },
            { categoryCode: 'SEBC', subcategoryCode: 'MU', value: 7 },
            { categoryCode: 'SEBC', subcategoryCode: 'LC', value: 1 },
            { categoryCode: 'SEBC', subcategoryCode: 'OBX', value: 1 },
            { categoryCode: 'SEBC', subcategoryCode: 'OBH', value: 3 },
          ],
        },
        {
          poolCode: 'SC',
          poolName: 'Scheduled Caste (SC)',
          poolType: 'SOCIAL_RESERVATION',
          basePercentage: 15,
          allocations: [{ categoryCode: 'SC', value: 15 }],
        },
        {
          poolCode: 'ST',
          poolName: 'Scheduled Tribe (ST)',
          poolType: 'SOCIAL_RESERVATION',
          basePercentage: 5,
          allocations: [{ categoryCode: 'ST', value: 5 }],
        },
      ],
      additionalRules: standardAdditionalRules,
      conversions: govtConversionChain,
    });

    // 3B. Government College Wayanad District Override (2025-26 UG DRAFT)
    await seedDraftPolicy({
      code: 'UG-GOVT-WAYANAD-2025',
      name: 'UG Government Colleges — Wayanad District Reservation (2025–26 Draft)',
      description: 'Wayanad district variation: SC 5% and ST 15% (Open 60%, SEBC 20%).',
      sourceReference: 'KU FYUGP Prospectus 2025–26, Wayanad District SC/ST Provision',
      collegeTypeCode: 'GOVERNMENT',
      district: 'Wayanad',
      pools: [
        {
          poolCode: 'OPEN',
          poolName: 'Open Merit Quota',
          poolType: 'OPEN_MERIT',
          basePercentage: 60,
          allocations: [{ categoryCode: 'OPEN', value: 60 }],
        },
        {
          poolCode: 'SEBC',
          poolName: 'SEBC Reservation Pool (20%)',
          poolType: 'SOCIAL_RESERVATION',
          basePercentage: 20,
          allocations: [
            { categoryCode: 'SEBC', subcategoryCode: 'ETB', value: 8 },
            { categoryCode: 'SEBC', subcategoryCode: 'MU', value: 7 },
            { categoryCode: 'SEBC', subcategoryCode: 'LC', value: 1 },
            { categoryCode: 'SEBC', subcategoryCode: 'OBX', value: 1 },
            { categoryCode: 'SEBC', subcategoryCode: 'OBH', value: 3 },
          ],
        },
        {
          poolCode: 'SC',
          poolName: 'Scheduled Caste (Wayanad 5%)',
          poolType: 'SOCIAL_RESERVATION',
          basePercentage: 5,
          allocations: [{ categoryCode: 'SC', value: 5 }],
        },
        {
          poolCode: 'ST',
          poolName: 'Scheduled Tribe (Wayanad 15%)',
          poolType: 'SOCIAL_RESERVATION',
          basePercentage: 15,
          allocations: [{ categoryCode: 'ST', value: 15 }],
        },
      ],
      additionalRules: standardAdditionalRules,
      conversions: govtConversionChain,
    });

    // 3C. Self-Financing / 50% Management + 50% Merit Half Nested Model (2025-26 UG DRAFT)
    await seedDraftPolicy({
      code: 'UG-SF-50-50-2025',
      name: 'UG Self-Financing — 50% Merit / 50% Management Nested Model (2025–26 Draft)',
      description: '50% Management + 50% Merit parent pool distributed as Open 65%, SC 8%, ST 2%, ETB 9%, MU 8%, LC 2%, OBX 1%, OBH 5% of merit half.',
      sourceReference: 'KU FYUGP Prospectus 2025–26, Unaided / Self-Financing Programmes',
      collegeTypeCode: 'SELF_FINANCING',
      district: null,
      pools: [
        {
          poolCode: 'MERIT_HALF',
          poolName: 'Merit Pool (50% of Sanctioned Intake)',
          poolType: 'OPEN_MERIT',
          basePercentage: 50,
          allocations: [
            { categoryCode: 'OPEN', value: 65, percentageBase: 'PARENT_POOL' },
            { categoryCode: 'SC', value: 8, percentageBase: 'PARENT_POOL' },
            { categoryCode: 'ST', value: 2, percentageBase: 'PARENT_POOL' },
            { categoryCode: 'SEBC', subcategoryCode: 'ETB', value: 9, percentageBase: 'PARENT_POOL' },
            { categoryCode: 'SEBC', subcategoryCode: 'MU', value: 8, percentageBase: 'PARENT_POOL' },
            { categoryCode: 'SEBC', subcategoryCode: 'LC', value: 2, percentageBase: 'PARENT_POOL' },
            { categoryCode: 'SEBC', subcategoryCode: 'OBX', value: 1, percentageBase: 'PARENT_POOL' },
            { categoryCode: 'SEBC', subcategoryCode: 'OBH', value: 5, percentageBase: 'PARENT_POOL' },
          ],
        },
        {
          poolCode: 'MANAGEMENT',
          poolName: 'Management Pool (50% of Sanctioned Intake)',
          poolType: 'MANAGEMENT',
          basePercentage: 50,
          allocations: [{ categoryCode: 'MANAGEMENT', value: 50, percentageBase: 'SANCTIONED_INTAKE' }],
        },
      ],
      additionalRules: [standardAdditionalRules[0], standardAdditionalRules[1]],
      conversions: govtConversionChain,
    });
  },

  async down() {
    // Non-destructive rollback; keep seeded reference categories and permissions intact.
  },
};
