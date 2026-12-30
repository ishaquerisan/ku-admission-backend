'use strict';

const crypto = require('crypto');

/**
 * Admission Streams, Programme Structures, Qualification Types & Default Cycles (Production Core)
 */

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

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // 1. Seed Admission Types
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

    // 2. Seed Programme Structures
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

    // 3. Seed Qualification Types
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

    // 4. Map Admission Types <-> Programme Structures & Qualification Types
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

    // 5. Ensure default UG Admission Cycle exists for active academic year
    const [years] = await queryInterface.sequelize.query(
      "SELECT id, code, name FROM academic_years ORDER BY is_current DESC, CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END, id DESC LIMIT 1",
    );
    const ugTypeId = typeMap.get('UG');
    if (years.length > 0 && ugTypeId) {
      const ay = years[0];
      const cycleCode = `UG-${ay.code}`;
      const [existingCycle] = await queryInterface.sequelize.query(
        'SELECT id FROM admission_cycles WHERE code = :code LIMIT 1',
        { replacements: { code: cycleCode } },
      );
      if (existingCycle.length === 0) {
        await queryInterface.bulkInsert('admission_cycles', [
          {
            public_id: crypto.randomUUID(),
            admission_type_id: ugTypeId,
            academic_year_id: ay.id,
            code: cycleCode,
            name: `UG Admission ${ay.name}`,
            description: `Centralised UG (FYUGP) Admission Cycle for ${ay.name}.`,
            status: 'OPEN',
            application_starts_at: new Date('2026-05-01T00:00:00Z'),
            application_ends_at: new Date('2026-08-31T23:59:59Z'),
            configuration_version: 1,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  async down() {
    // Non-destructive rollback for core admission streams
  },
};
