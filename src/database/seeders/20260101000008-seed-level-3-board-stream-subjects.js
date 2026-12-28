'use strict';

const crypto = require('crypto');

/**
 * Seeds default active & approved examination_schemes, board_streams, and
 * board_stream_subjects for recognised boards (Kerala DHSE, Kerala VHSE, CBSE, CISCE ISC)
 * so students can select Board -> Stream -> Language & Core Subjects with official max marks.
 * Fully idempotent.
 */

const BOARD_CONFIGS = [
  {
    boardCode: 'KERALA_DHSE',
    schemeCode: 'DHSE_PLUS2_2020',
    schemeName: 'Kerala DHSE Higher Secondary (Plus Two)',
    examinationType: 'Higher Secondary (Plus Two)',
    defaultMaxMarks: 200,
    streams: [
      {
        streamCode: 'SCIENCE',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 200 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'ARA', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'PHY', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'CHE', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'MAT', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'BIO', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'CS', type: 'ELECTIVE', compulsory: false, max: 200 },
        ],
      },
      {
        streamCode: 'COMMERCE',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 200 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'ARA', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'ACC', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'BST', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'ECO', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'CS', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'MAT', type: 'ELECTIVE', compulsory: false, max: 200 },
        ],
      },
      {
        streamCode: 'HUMANITIES',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 200 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'ARA', type: 'LANGUAGE', compulsory: false, max: 200 },
          { code: 'HIS', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'POL', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'SOC', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'ECO', type: 'ELECTIVE', compulsory: false, max: 200 },
        ],
      },
    ],
  },
  {
    boardCode: 'KERALA_VHSE',
    schemeCode: 'VHSE_PLUS2_2020',
    schemeName: 'Kerala VHSE Higher Secondary',
    examinationType: 'Vocational Higher Secondary (Plus Two)',
    defaultMaxMarks: 200,
    streams: [
      {
        streamCode: 'SCIENCE',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 200 },
          { code: 'PHY', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'CHE', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'MAT', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'BIO', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'CS', type: 'ELECTIVE', compulsory: false, max: 200 },
        ],
      },
      {
        streamCode: 'COMMERCE',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 200 },
          { code: 'ACC', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'BST', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'ECO', type: 'ELECTIVE', compulsory: false, max: 200 },
        ],
      },
      {
        streamCode: 'VOCATIONAL',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 200 },
          { code: 'PHY', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'CHE', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'MAT', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'BIO', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'ACC', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'BST', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'ECO', type: 'ELECTIVE', compulsory: false, max: 200 },
          { code: 'CS', type: 'ELECTIVE', compulsory: false, max: 200 },
        ],
      },
    ],
  },
  {
    boardCode: 'CBSE',
    schemeCode: 'CBSE_CLASS12_2020',
    schemeName: 'CBSE Senior School Certificate (Class XII)',
    examinationType: 'Senior School Certificate (Class XII)',
    defaultMaxMarks: 100,
    streams: [
      {
        streamCode: 'SCIENCE',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 100 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'ARA', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'PHY', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'CHE', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'MAT', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'BIO', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'CS', type: 'ELECTIVE', compulsory: false, max: 100 },
        ],
      },
      {
        streamCode: 'COMMERCE',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 100 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'ACC', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'BST', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'ECO', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'MAT', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'CS', type: 'ELECTIVE', compulsory: false, max: 100 },
        ],
      },
      {
        streamCode: 'HUMANITIES',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 100 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'HIS', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'POL', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'SOC', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'ECO', type: 'ELECTIVE', compulsory: false, max: 100 },
        ],
      },
    ],
  },
  {
    boardCode: 'CISCE_ISC',
    schemeCode: 'CISCE_ISC_2020',
    schemeName: 'CISCE Indian School Certificate (ISC Class XII)',
    examinationType: 'Indian School Certificate (Class XII)',
    defaultMaxMarks: 100,
    streams: [
      {
        streamCode: 'SCIENCE',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 100 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'PHY', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'CHE', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'MAT', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'BIO', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'CS', type: 'ELECTIVE', compulsory: false, max: 100 },
        ],
      },
      {
        streamCode: 'COMMERCE',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 100 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'ACC', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'BST', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'ECO', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'MAT', type: 'ELECTIVE', compulsory: false, max: 100 },
        ],
      },
      {
        streamCode: 'HUMANITIES',
        subjects: [
          { code: 'ENG', type: 'LANGUAGE', compulsory: true, max: 100 },
          { code: 'MAL', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'HIN', type: 'LANGUAGE', compulsory: false, max: 100 },
          { code: 'HIS', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'POL', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'SOC', type: 'ELECTIVE', compulsory: false, max: 100 },
          { code: 'ECO', type: 'ELECTIVE', compulsory: false, max: 100 },
        ],
      },
    ],
  },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const sequelize = queryInterface.sequelize;

    const [boards] = await sequelize.query(
      'SELECT id, board_code FROM education_boards',
    );
    const boardByCode = new Map(boards.map((b) => [b.board_code, b.id]));

    const [streams] = await sequelize.query(
      'SELECT id, stream_code, stream_name FROM academic_streams',
    );
    const streamByCode = new Map(streams.map((s) => [s.stream_code, s]));

    const [subjects] = await sequelize.query(
      'SELECT id, subject_code, subject_name, is_language, language_type FROM academic_subjects',
    );
    const subjectByCode = new Map(subjects.map((s) => [s.subject_code, s]));

    for (const cfg of BOARD_CONFIGS) {
      const boardId = boardByCode.get(cfg.boardCode);
      if (!boardId) continue;

      let [existingSchemes] = await sequelize.query(
        'SELECT id FROM examination_schemes WHERE education_board_id = :boardId AND scheme_code = :schemeCode LIMIT 1',
        { replacements: { boardId, schemeCode: cfg.schemeCode } },
      );

      let schemeId;
      if (existingSchemes.length > 0) {
        schemeId = existingSchemes[0].id;
      } else {
        await queryInterface.bulkInsert('examination_schemes', [
          {
            public_id: crypto.randomUUID(),
            education_board_id: boardId,
            scheme_code: cfg.schemeCode,
            scheme_name: cfg.schemeName,
            examination_type: cfg.examinationType,
            exam_year_from: 2020,
            exam_year_to: null,
            version_number: 1,
            effective_from: '2020-01-01',
            effective_to: null,
            status: 'ACTIVE',
            approval_status: 'APPROVED',
            approved_at: now,
            official_reference: 'Default Level 3 board-stream-subject seed',
            created_at: now,
            updated_at: now,
          },
        ]);
        const [inserted] = await sequelize.query(
          'SELECT id FROM examination_schemes WHERE education_board_id = :boardId AND scheme_code = :schemeCode LIMIT 1',
          { replacements: { boardId, schemeCode: cfg.schemeCode } },
        );
        schemeId = inserted[0].id;
      }

      for (let sIdx = 0; sIdx < cfg.streams.length; sIdx++) {
        const stCfg = cfg.streams[sIdx];
        const streamRow = streamByCode.get(stCfg.streamCode);
        if (!streamRow) continue;

        let [existingBs] = await sequelize.query(
          'SELECT id FROM board_streams WHERE examination_scheme_id = :schemeId AND academic_stream_id = :streamId LIMIT 1',
          { replacements: { schemeId, streamId: streamRow.id } },
        );

        let boardStreamId;
        if (existingBs.length > 0) {
          boardStreamId = existingBs[0].id;
        } else {
          await queryInterface.bulkInsert('board_streams', [
            {
              public_id: crypto.randomUUID(),
              examination_scheme_id: schemeId,
              academic_stream_id: streamRow.id,
              board_stream_code: `${cfg.boardCode}_${stCfg.streamCode}`,
              board_stream_name: streamRow.stream_name,
              status: 'ACTIVE',
              display_order: sIdx + 1,
              created_at: now,
              updated_at: now,
            },
          ]);
          const [insertedBs] = await sequelize.query(
            'SELECT id FROM board_streams WHERE examination_scheme_id = :schemeId AND academic_stream_id = :streamId LIMIT 1',
            { replacements: { schemeId, streamId: streamRow.id } },
          );
          boardStreamId = insertedBs[0].id;
        }

        for (let subjIdx = 0; subjIdx < stCfg.subjects.length; subjIdx++) {
          const subjCfg = stCfg.subjects[subjIdx];
          const subjRow = subjectByCode.get(subjCfg.code);
          if (!subjRow) continue;

          const [existingBss] = await sequelize.query(
            'SELECT id FROM board_stream_subjects WHERE board_stream_id = :boardStreamId AND academic_subject_id = :subjectId LIMIT 1',
            {
              replacements: {
                boardStreamId,
                subjectId: subjRow.id,
              },
            },
          );

          if (existingBss.length === 0) {
            await queryInterface.bulkInsert('board_stream_subjects', [
              {
                public_id: crypto.randomUUID(),
                board_stream_id: boardStreamId,
                academic_subject_id: subjRow.id,
                board_subject_code: `${cfg.boardCode}_${subjCfg.code}`,
                board_subject_name: subjRow.subject_name,
                subject_type: subjCfg.type,
                is_language_override: Boolean(subjRow.is_language),
                language_type_override: subjRow.language_type || null,
                marks_structure_type: 'TOTAL_ONLY',
                theory_max_marks: null,
                practical_max_marks: null,
                internal_max_marks: null,
                other_component_max_marks: null,
                total_max_marks: subjCfg.max,
                is_compulsory: Boolean(subjCfg.compulsory),
                is_optional: !subjCfg.compulsory,
                is_vocational: stCfg.streamCode === 'VOCATIONAL',
                display_order: subjIdx + 1,
                status: 'ACTIVE',
                official_reference: 'Default Level 3 board-stream-subject seed',
                created_at: now,
                updated_at: now,
              },
            ]);
          }
        }
      }
    }
  },

  async down(queryInterface) {
    const schemeCodes = BOARD_CONFIGS.map((c) => c.schemeCode);
    const [schemes] = await queryInterface.sequelize.query(
      'SELECT id FROM examination_schemes WHERE scheme_code IN (:codes)',
      { replacements: { codes: schemeCodes } },
    );
    if (schemes.length === 0) return;
    const schemeIds = schemes.map((s) => s.id);
    const [bsRows] = await queryInterface.sequelize.query(
      'SELECT id FROM board_streams WHERE examination_scheme_id IN (:schemeIds)',
      { replacements: { schemeIds } },
    );
    if (bsRows.length > 0) {
      const bsIds = bsRows.map((r) => r.id);
      await queryInterface.bulkDelete('board_stream_subjects', {
        board_stream_id: bsIds,
      });
      await queryInterface.bulkDelete('board_streams', { id: bsIds });
    }
    await queryInterface.bulkDelete('examination_schemes', { id: schemeIds });
  },
};
