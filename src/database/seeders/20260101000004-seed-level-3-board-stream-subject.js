'use strict';

const crypto = require('crypto');

const SAMPLE_BOARDS = [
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
module.exports = {
  async up(queryInterface) {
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
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('academic_subjects', {
      subject_code: SAMPLE_SUBJECTS.map((s) => s.subject_code),
    });
    await queryInterface.bulkDelete('academic_streams', {
      stream_code: SAMPLE_STREAMS.map((s) => s.stream_code),
    });
    await queryInterface.bulkDelete('education_boards', {
      board_code: SAMPLE_BOARDS.map((b) => b.board_code),
    });
  },
};
