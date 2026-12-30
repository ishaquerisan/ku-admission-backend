'use strict';

const crypto = require('crypto');

/**
 * Qualification Education Boards, Examination Schemes, Academic Streams,
 * Academic Subjects & Board-Stream-Subject Mappings (Production Core)
 */

const SAMPLE_BOARDS = [
  {
    board_code: 'KERALA_DHSE',
    board_name: 'Kerala Directorate of Higher Secondary Education (DHSE)',
    board_type: 'STATE',
    country: 'India',
    region: 'Kerala',
    recognition_status: 'RECOGNISED',
    is_recognised_for_admission: true,
    status: 'ACTIVE',
    maximum_subject_count: 6,
    official_reference: 'Official Kerala DHSE Plus Two Board',
  },
  {
    board_code: 'KERALA_HSE',
    board_name: 'Kerala Directorate of Higher Secondary Education (HSE)',
    board_type: 'STATE',
    country: 'India',
    region: 'Kerala',
    recognition_status: 'RECOGNISED',
    is_recognised_for_admission: true,
    status: 'ACTIVE',
    maximum_subject_count: 6,
    official_reference: 'Sample seed — confirm against active academic-year prospectus',
  },
  {
    board_code: 'KERALA_VHSE',
    board_name: 'Kerala Vocational Higher Secondary Education (VHSE)',
    board_type: 'STATE',
    country: 'India',
    region: 'Kerala',
    recognition_status: 'RECOGNISED',
    is_recognised_for_admission: true,
    status: 'ACTIVE',
    maximum_subject_count: 6,
    official_reference: 'Sample seed — confirm against active academic-year prospectus',
  },
  {
    board_code: 'CBSE',
    board_name: 'Central Board of Secondary Education (CBSE)',
    board_type: 'CENTRAL',
    country: 'India',
    region: null,
    recognition_status: 'RECOGNISED',
    is_recognised_for_admission: true,
    status: 'ACTIVE',
    maximum_subject_count: 5,
    official_reference: 'Sample seed — confirm against active academic-year prospectus',
  },
  {
    board_code: 'CISCE_ISC',
    board_name: 'Council for the Indian School Certificate Examinations (ISC)',
    board_type: 'CENTRAL',
    country: 'India',
    region: null,
    recognition_status: 'RECOGNISED',
    is_recognised_for_admission: true,
    status: 'ACTIVE',
    maximum_subject_count: 5,
    official_reference: 'Sample seed — confirm against active academic-year prospectus',
  },
  {
    board_code: 'NIOS',
    board_name: 'National Institute of Open Schooling (NIOS)',
    board_type: 'NATIONAL_OPEN',
    country: 'India',
    region: null,
    recognition_status: 'EQUIVALENCY_REQUIRED',
    is_recognised_for_admission: false,
    status: 'UNDER_REVIEW',
    maximum_subject_count: 5,
    official_reference: 'Awaiting academic-year equivalency confirmation',
  },
];

const SAMPLE_STREAMS = [
  { stream_code: 'SCIENCE', stream_name: 'Science', broad_group: 'Science', display_order: 1 },
  { stream_code: 'COMMERCE', stream_name: 'Commerce', broad_group: 'Commerce', display_order: 2 },
  { stream_code: 'HUMANITIES', stream_name: 'Humanities', broad_group: 'Humanities', display_order: 3 },
  { stream_code: 'VOCATIONAL', stream_name: 'Vocational', broad_group: 'Vocational', display_order: 4 },
];

const SAMPLE_SUBJECTS = [
  { subject_code: 'ENG', subject_name: 'English', subject_category: 'LANGUAGE', is_language: true, language_type: 'ENGLISH', display_order: 1 },
  { subject_code: 'MAL', subject_name: 'Malayalam', subject_category: 'LANGUAGE', is_language: true, language_type: 'FIRST_LANGUAGE', display_order: 2 },
  { subject_code: 'HIN', subject_name: 'Hindi', subject_category: 'LANGUAGE', is_language: true, language_type: 'ADDITIONAL_LANGUAGE', display_order: 3 },
  { subject_code: 'ARA', subject_name: 'Arabic', subject_category: 'LANGUAGE', is_language: true, language_type: 'ADDITIONAL_LANGUAGE', display_order: 4 },
  { subject_code: 'PHY', subject_name: 'Physics', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 10 },
  { subject_code: 'CHE', subject_name: 'Chemistry', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 11 },
  { subject_code: 'MAT', subject_name: 'Mathematics', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 12 },
  { subject_code: 'BIO', subject_name: 'Biology', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 13 },
  { subject_code: 'CS', subject_name: 'Computer Science', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 14 },
  { subject_code: 'ACC', subject_name: 'Accountancy', subject_category: 'COMMERCE', is_language: false, language_type: null, display_order: 20 },
  { subject_code: 'BST', subject_name: 'Business Studies', subject_category: 'COMMERCE', is_language: false, language_type: null, display_order: 21 },
  { subject_code: 'ECO', subject_name: 'Economics', subject_category: 'COMMERCE', is_language: false, language_type: null, display_order: 22 },
  { subject_code: 'HIS', subject_name: 'History', subject_category: 'HUMANITIES', is_language: false, language_type: null, display_order: 30 },
  { subject_code: 'POL', subject_name: 'Political Science', subject_category: 'HUMANITIES', is_language: false, language_type: null, display_order: 31 },
  { subject_code: 'SOC', subject_name: 'Sociology', subject_category: 'HUMANITIES', is_language: false, language_type: null, display_order: 32 },
];

/** @type {import('sequelize-cli').Migration} */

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

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Part 1: Education Boards, Academic Streams & Academic Subjects
    {

    const now = new Date();

    for (const board of SAMPLE_BOARDS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM education_boards WHERE board_code = :code LIMIT 1',
        { replacements: { code: board.board_code } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('education_boards', [
          {
            public_id: crypto.randomUUID(),
            ...board,
            created_at: now,
            updated_at: now,
          },
        ]);
      } else {
        await queryInterface.sequelize.query(
          'UPDATE education_boards SET maximum_subject_count = :maxCount, updated_at = :now WHERE id = :id',
          { replacements: { maxCount: board.maximum_subject_count, now, id: existing[0].id } },
        );
      }
    }

    for (const stream of SAMPLE_STREAMS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM academic_streams WHERE stream_code = :code LIMIT 1',
        { replacements: { code: stream.stream_code } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('academic_streams', [
          {
            public_id: crypto.randomUUID(),
            ...stream,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    for (const subject of SAMPLE_SUBJECTS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM academic_subjects WHERE subject_code = :code LIMIT 1',
        { replacements: { code: subject.subject_code } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('academic_subjects', [
          {
            public_id: crypto.randomUUID(),
            ...subject,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
    }

    // Part 2: Examination Schemes, Board Streams & Board-Stream Subjects
    {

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
    }
  },

  async down() {
    // Non-destructive rollback for core qualification masters
  },
};
