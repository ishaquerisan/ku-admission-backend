'use strict';

const crypto = require('crypto');

/**
 * University Profile, Active Academic Year & Institution Lookup Masters (Production Core)
 */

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

    // 1. Seed default active Academic Year (2026-27) if none exists
    const [existingYears] = await queryInterface.sequelize.query(
      'SELECT id FROM academic_years LIMIT 1',
    );
    if (existingYears.length === 0) {
      await queryInterface.bulkInsert('academic_years', [
        {
          public_id: crypto.randomUUID(),
          name: '2026-27',
          code: '2026-27',
          start_date: '2026-06-01',
          end_date: '2027-05-31',
          status: 'ACTIVE',
          is_current: true,
          created_at: now,
          updated_at: now,
        },
      ]);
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

  async down() {
    // Non-destructive rollback for core master data
  },
};
