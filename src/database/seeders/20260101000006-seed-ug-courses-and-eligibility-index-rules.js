'use strict';

const crypto = require('crypto');

/**
 * Kannur University FYUGP 2025-26 Complete UG Course, Eligibility & Index Calculation Seeder
 *
 * Seeds (idempotently, inside a transaction):
 *   1. Missing official Higher Secondary subjects into `academic_subjects`
 *   2. 66 distinct UG / Integrated-UG programmes across all 8 faculties into `courses`
 *   3. Official programme eligibility rules into `course_eligibility_rules` + `course_eligibility_conditions`
 *   4. Official programme index formulas into `course_index_rules` + `course_index_components`
 *
 * Rules & Safeguards:
 *   - Uses only existing tables, foreign keys, and enum values.
 *   - Never duplicates existing subjects, courses, eligibility rules, or index rules.
 *   - Never mixes student-level weightage (NSS/NCC/SPC) or attempt deductions into course index rules.
 *   - Non-CAP Fine Arts programmes (50:50 aptitude) are marked `default_cap_participation: false`
 *     and their index rules are stored in `DRAFT` status for college aptitude-test workflow.
 */

// Additional official Higher Secondary subjects required by KU FYUGP 2025-26 eligibility & index rules
// (Existing 15 subjects: ENG, MAL, HIN, ARA, PHY, CHE, MAT, BIO, CS, ACC, BST, ECO, HIS, POL, SOC)
const ADDITIONAL_OFFICIAL_SUBJECTS = [
  { subject_code: 'SAN', subject_name: 'Sanskrit', subject_category: 'LANGUAGE', is_language: true, language_type: 'ADDITIONAL_LANGUAGE', display_order: 5 },
  { subject_code: 'KAN', subject_name: 'Kannada', subject_category: 'LANGUAGE', is_language: true, language_type: 'ADDITIONAL_LANGUAGE', display_order: 6 },
  { subject_code: 'URD', subject_name: 'Urdu', subject_category: 'LANGUAGE', is_language: true, language_type: 'ADDITIONAL_LANGUAGE', display_order: 7 },
  { subject_code: 'COM_ENG', subject_name: 'Communicative English / Functional English', subject_category: 'LANGUAGE', is_language: true, language_type: 'OTHER_LANGUAGE', display_order: 8 },
  { subject_code: 'GEO', subject_name: 'Geology', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 15 },
  { subject_code: 'GEOG', subject_name: 'Geography', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 16 },
  { subject_code: 'STAT', subject_name: 'Statistics', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 17 },
  { subject_code: 'HSC', subject_name: 'Home Science', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 18 },
  { subject_code: 'PSY', subject_name: 'Psychology', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 19 },
  { subject_code: 'ELX', subject_name: 'Electronics', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 20 },
  { subject_code: 'CA', subject_name: 'Computer Applications', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 21 },
  { subject_code: 'IP', subject_name: 'Informatics Practices', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 22 },
  { subject_code: 'IT', subject_name: 'Information Technology', subject_category: 'SCIENCE', is_language: false, language_type: null, display_order: 23 },
  { subject_code: 'MGMT', subject_name: 'Management Studies', subject_category: 'COMMERCE', is_language: false, language_type: null, display_order: 24 },
  { subject_code: 'AUD', subject_name: 'Auditing', subject_category: 'COMMERCE', is_language: false, language_type: null, display_order: 25 },
  { subject_code: 'BNK', subject_name: 'Banking', subject_category: 'COMMERCE', is_language: false, language_type: null, display_order: 26 },
  { subject_code: 'ITAX', subject_name: 'Income Tax', subject_category: 'COMMERCE', is_language: false, language_type: null, display_order: 27 },
  { subject_code: 'ISL_HIS', subject_name: 'Islamic History', subject_category: 'HUMANITIES', is_language: false, language_type: null, display_order: 33 },
  { subject_code: 'LOG', subject_name: 'Logic', subject_category: 'HUMANITIES', is_language: false, language_type: null, display_order: 34 },
  { subject_code: 'CIV', subject_name: 'Civics', subject_category: 'HUMANITIES', is_language: false, language_type: null, display_order: 35 },
  { subject_code: 'JOUR', subject_name: 'Journalism / Media Studies', subject_category: 'HUMANITIES', is_language: false, language_type: null, display_order: 36 },
  { subject_code: 'TOUR', subject_name: 'Travel and Tourism', subject_category: 'VOCATIONAL', is_language: false, language_type: null, display_order: 40 },
  { subject_code: 'CATER', subject_name: 'Catering and Hospitality Management', subject_category: 'VOCATIONAL', is_language: false, language_type: null, display_order: 41 },
];

// Reusable eligibility condition helpers
const condQualPass = (group = 1, seq = 1) => ({
  condition_group: group,
  condition_type: 'QUALIFICATION',
  operator: 'IN',
  subject_code: null,
  expected_value: 'Higher Secondary (Plus Two),VHSE,CBSE,CISCE,Equivalent',
  configuration: { values: ['Higher Secondary (Plus Two)', 'VHSE', 'CBSE', 'CISCE', 'Equivalent'] },
  sequence: seq,
});

const condStream = (streamCode, group = 1, seq = 1) => ({
  condition_group: group,
  condition_type: 'STREAM',
  operator: 'EQUALS',
  subject_code: null,
  expected_value: streamCode,
  configuration: { streamCodes: [streamCode] },
  sequence: seq,
});

const condSubjExists = (subjectCode, group = 1, seq = 1) => ({
  condition_group: group,
  condition_type: 'SUBJECT_EXISTS',
  operator: 'EXISTS',
  subject_code: subjectCode,
  expected_value: null,
  configuration: null,
  sequence: seq,
});

const condMinPct = (pct, group = 1, seq = 1) => ({
  condition_group: group,
  condition_type: 'TOTAL_PERCENTAGE',
  operator: 'GREATER_THAN_OR_EQUAL',
  subject_code: null,
  expected_value: String(pct),
  configuration: null,
  sequence: seq,
});

// Reusable index component helpers
const compBaseTotal = () => ({
  component_type: 'QUALIFYING_TOTAL',
  operation: 'SET_BASE',
  subject_code: null,
  multiplier: null,
  percentage: null,
  fixed_value: null,
  configuration: { standardBoardNote: 'Use normalized total to 1200 for CBSE/CISCE/other boards per Prospectus pp. 24-25' },
  sequence: 1,
});

const compSubjAdd = (subjectCode, seq = 2, multiplier = 1) => ({
  component_type: multiplier === 1 ? 'SUBJECT_MARK_ADDITION' : 'SUBJECT_MULTIPLIER',
  operation: 'ADD',
  subject_code: subjectCode,
  multiplier,
  percentage: null,
  fixed_value: null,
  configuration: null,
  sequence: seq,
});

const compSubjPctOfMarks = (subjectCode, pct, seq = 2, optional = false) => ({
  component_type: 'SUBJECT_MARK_ADDITION',
  operation: 'ADD',
  subject_code: subjectCode,
  multiplier: Number((pct / 100).toFixed(4)),
  percentage: pct,
  fixed_value: null,
  configuration: optional ? { applyOnlyIfStudied: true, percentageOfSubjectMarks: pct } : { percentageOfSubjectMarks: pct },
  sequence: seq,
});

const compConditionalBonus = (templateCode, subjectCodes, fixedBonus, seq = 2, extraCfg = {}) => ({
  component_type: 'CUSTOM_COMPONENT',
  operation: 'ADD',
  subject_code: null,
  multiplier: null,
  percentage: null,
  fixed_value: fixedBonus,
  configuration: {
    templateCode,
    subjectCodes,
    bonusMarks: fixedBonus,
    ...extraCfg,
  },
  sequence: seq,
});

const BCOM_COMMERCE_SUBJECTS = ['ACC', 'BST', 'MGMT', 'AUD', 'CA', 'BNK', 'ITAX', 'ECO'];

// Standard B.Com eligibility: Commerce stream pass OR Non-Commerce with >= 45% aggregate
const bcomEligibility = (progName) => ({
  rule_name: `${progName} Eligibility (FYUGP 2025-26)`,
  description: 'Prospectus Sec 7F: Commerce stream candidates require qualifying pass; Non-Commerce candidates require minimum 45% aggregate.',
  conditions: [
    condStream('COMMERCE', 1, 1),
    condMinPct(45, 2, 1),
  ],
});

// Standard B.Com index: Qualifying Total + 25 marks per eligible Commerce subject (max 75)
const bcomIndex = (progName) => ({
  rule_name: `${progName} Index Formula (FYUGP 2025-26)`,
  description: 'Prospectus Sec 7F: Qualifying examination total + 25 marks for each eligible Commerce subject studied (maximum 75 marks).',
  components: [
    compBaseTotal(),
    compConditionalBonus('COMMERCE_SUBJECT_BONUS_CAPPED', BCOM_COMMERCE_SUBJECTS, 25, 2, {
      perSubjectMarks: 25,
      maximumBonus: 75,
      requiresAdminEngineExtension: true,
    }),
  ],
});

// Standard Language eligibility & index helper
const languageProgrammeEntry = (code, name, shortName, langSubjCode, optNote) => ({
  course: {
    programme_code: code,
    programme_name: name,
    short_name: shortName,
    programme_level: 'UG',
    category_code: 'LANGUAGES',
    faculty_group: 'Faculty of Languages and Literature',
    duration_years: 4,
    duration_semesters: 8,
    award_title: `${shortName} (FYUGP Honours)`,
    is_language_programme: true,
    subject_specific_index_required: true,
    official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7E (pp. 20-21)',
  },
  eligibility: {
    rule_name: `${name} Eligibility (FYUGP 2025-26)`,
    description: 'Prospectus Sec 7E: Pass in Plus Two / VHSE / equivalent recognised examination.',
    conditions: [condQualPass(1, 1)],
  },
  indexRule: {
    rule_name: `${name} Index Formula (FYUGP 2025-26)`,
    description: `Prospectus Sec 7E: Qualifying total + twice ${shortName.replace('B.A. ', '')} marks. ${optNote}`,
    components: [
      compBaseTotal(),
      compSubjAdd(langSubjCode, 2, 2),
      compConditionalBonus('OPTIONAL_LANGUAGE_BONUS', [langSubjCode], 20, 3, {
        condition: 'Add 20 marks if studied as Optional subject',
        requiresAdminEngineExtension: true,
      }),
    ],
  },
});

const KU_UG_PROGRAMMES = [
  // =========================================================================
  // A. FACULTY OF SCIENCE (24 Programmes)
  // =========================================================================
  {
    course: {
      programme_code: 'BSC-MAT',
      programme_name: 'B.Sc. Mathematics',
      short_name: 'B.Sc. Maths',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Mathematics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 16)',
    },
    eligibility: {
      rule_name: 'B.Sc. Mathematics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two in Science stream with Mathematics as one of the subjects.',
      conditions: [condStream('SCIENCE', 1, 1), condSubjExists('MAT', 1, 2)],
    },
    indexRule: {
      rule_name: 'B.Sc. Mathematics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Mathematics marks.',
      components: [compBaseTotal(), compSubjAdd('MAT', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-PHY',
      programme_name: 'B.Sc. Physics',
      short_name: 'B.Sc. Physics',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Physics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 16)',
    },
    eligibility: {
      rule_name: 'B.Sc. Physics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two / equivalent with Physics as one of the subjects.',
      conditions: [condSubjExists('PHY', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Physics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Physics marks.',
      components: [compBaseTotal(), compSubjAdd('PHY', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-CHE',
      programme_name: 'B.Sc. Chemistry',
      short_name: 'B.Sc. Chemistry',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Chemistry',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 16)',
    },
    eligibility: {
      rule_name: 'B.Sc. Chemistry Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two / equivalent with Chemistry as one of the subjects.',
      conditions: [condSubjExists('CHE', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Chemistry Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Chemistry marks.',
      components: [compBaseTotal(), compSubjAdd('CHE', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-ZOO',
      programme_name: 'B.Sc. Zoology',
      short_name: 'B.Sc. Zoology',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Zoology',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 16)',
    },
    eligibility: {
      rule_name: 'B.Sc. Zoology Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two / equivalent with Biology as one of the subjects.',
      conditions: [condSubjExists('BIO', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Zoology Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Biology marks.',
      components: [compBaseTotal(), compSubjAdd('BIO', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-BOT',
      programme_name: 'B.Sc. Botany',
      short_name: 'B.Sc. Botany',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Botany',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 16)',
    },
    eligibility: {
      rule_name: 'B.Sc. Botany Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two / equivalent with Biology as one of the subjects.',
      conditions: [condSubjExists('BIO', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Botany Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Biology marks.',
      components: [compBaseTotal(), compSubjAdd('BIO', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-GEO',
      programme_name: 'B.Sc. Geology',
      short_name: 'B.Sc. Geology',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Geology',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Geology Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with any one of Physics, Chemistry, Mathematics, Geology, or Statistics.',
      conditions: [
        condSubjExists('PHY', 1, 1),
        condSubjExists('CHE', 2, 1),
        condSubjExists('MAT', 3, 1),
        condSubjExists('GEO', 4, 1),
        condSubjExists('STAT', 5, 1),
      ],
    },
    indexRule: {
      rule_name: 'B.Sc. Geology Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + 15% of Geology marks, where studied.',
      components: [compBaseTotal(), compSubjPctOfMarks('GEO', 15, 2, true)],
    },
  },
  {
    course: {
      programme_code: 'BSC-GEOG',
      programme_name: 'B.Sc. Geography',
      short_name: 'B.Sc. Geography',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Geography',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Geography Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Geography Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Geography marks (where studied).',
      components: [compBaseTotal(), compSubjAdd('GEOG', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-HSC',
      programme_name: 'B.Sc. Home Science',
      short_name: 'B.Sc. Home Science',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Home Science',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Home Science Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Biology and Chemistry.',
      conditions: [condSubjExists('BIO', 1, 1), condSubjExists('CHE', 1, 2)],
    },
    indexRule: {
      rule_name: 'B.Sc. Home Science Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + 20% of Home Science marks (where studied).',
      components: [compBaseTotal(), compSubjPctOfMarks('HSC', 20, 2, true)],
    },
  },
  {
    course: {
      programme_code: 'BSC-STAT',
      programme_name: 'B.Sc. Statistics',
      short_name: 'B.Sc. Statistics',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Statistics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Statistics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Mathematics or Statistics.',
      conditions: [condSubjExists('MAT', 1, 1), condSubjExists('STAT', 2, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Statistics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying total + best of Mathematics or Statistics marks (verify prospectus precedence).',
      components: [
        compBaseTotal(),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['STAT', 'MAT'], null, 2),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSC-PCHE',
      programme_name: 'B.Sc. Polymer Chemistry',
      short_name: 'B.Sc. Polymer Chem',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Polymer Chemistry',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Polymer Chemistry Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Chemistry as one of the subjects.',
      conditions: [condSubjExists('CHE', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Polymer Chemistry Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Chemistry marks.',
      components: [compBaseTotal(), compSubjAdd('CHE', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-BCHE',
      programme_name: 'B.Sc. Biochemistry',
      short_name: 'B.Sc. Biochemistry',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Biochemistry',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Biochemistry Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Chemistry and Biology.',
      conditions: [condSubjExists('CHE', 1, 1), condSubjExists('BIO', 1, 2)],
    },
    indexRule: {
      rule_name: 'B.Sc. Biochemistry Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Chemistry marks + Biology marks.',
      components: [compBaseTotal(), compSubjAdd('CHE', 2, 1), compSubjAdd('BIO', 3, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-PSY',
      programme_name: 'B.Sc. Psychology',
      short_name: 'B.Sc. Psychology',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Psychology',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Psychology Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Psychology Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Psychology marks (where studied).',
      components: [compBaseTotal(), compSubjAdd('PSY', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-MICR',
      programme_name: 'B.Sc. Microbiology',
      short_name: 'B.Sc. Microbiology',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Microbiology',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Microbiology Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Biology as one of the subjects.',
      conditions: [condSubjExists('BIO', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Microbiology Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Biology marks.',
      components: [compBaseTotal(), compSubjAdd('BIO', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-PLSC',
      programme_name: 'B.Sc. Plant Science',
      short_name: 'B.Sc. Plant Science',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Plant Science',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Plant Science Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Biology as one of the subjects.',
      conditions: [condSubjExists('BIO', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Plant Science Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Biology marks.',
      components: [compBaseTotal(), compSubjAdd('BIO', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-FOR',
      programme_name: 'B.Sc. Forestry',
      short_name: 'B.Sc. Forestry',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Forestry',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Forestry Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two in Science stream with Biology.',
      conditions: [condStream('SCIENCE', 1, 1), condSubjExists('BIO', 1, 2)],
    },
    indexRule: {
      rule_name: 'B.Sc. Forestry Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Biology marks.',
      components: [compBaseTotal(), compSubjAdd('BIO', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-BINF',
      programme_name: 'B.Sc. Bio Informatics',
      short_name: 'B.Sc. Bio Informatics',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Bio Informatics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Bio Informatics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two in Science stream with Biology or Mathematics.',
      conditions: [
        condStream('SCIENCE', 1, 1),
        condSubjExists('BIO', 1, 2),
        condStream('SCIENCE', 2, 1),
        condSubjExists('MAT', 2, 2),
      ],
    },
    indexRule: {
      rule_name: 'B.Sc. Bio Informatics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying total + best of Biology or Mathematics marks.',
      components: [
        compBaseTotal(),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['BIO', 'MAT'], null, 2),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSC-BTEC',
      programme_name: 'B.Sc. Biotechnology',
      short_name: 'B.Sc. Biotechnology',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Biotechnology',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 17)',
    },
    eligibility: {
      rule_name: 'B.Sc. Biotechnology Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Biology as one of the subjects.',
      conditions: [condSubjExists('BIO', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Biotechnology Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Biology marks.',
      components: [compBaseTotal(), compSubjAdd('BIO', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-ELX',
      programme_name: 'B.Sc. Electronics',
      short_name: 'B.Sc. Electronics',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Electronics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 18)',
    },
    eligibility: {
      rule_name: 'B.Sc. Electronics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two in Science stream with Mathematics.',
      conditions: [condStream('SCIENCE', 1, 1), condSubjExists('MAT', 1, 2)],
    },
    indexRule: {
      rule_name: 'B.Sc. Electronics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Mathematics marks + 20% of Computer Science/Electronics marks.',
      components: [
        compBaseTotal(),
        compSubjAdd('MAT', 2, 1),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['CS', 'ELX'], null, 3, {
          multiplier: 0.2,
          applyOnlyIfStudied: true,
        }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSC-CMAT',
      programme_name: 'B.Sc. Computational Mathematics',
      short_name: 'B.Sc. Comp. Maths',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Computational Mathematics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 18)',
    },
    eligibility: {
      rule_name: 'B.Sc. Computational Mathematics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Science stream with Mathematics; minimum aggregate 70% (SC: 60%, ST: 55%).',
      conditions: [
        condStream('SCIENCE', 1, 1),
        condSubjExists('MAT', 1, 2),
        {
          condition_group: 1,
          condition_type: 'CUSTOM',
          operator: 'EXISTS',
          subject_code: null,
          expected_value: '70',
          configuration: {
            templateCode: 'MIN_AGGREGATE_WITH_CATEGORY_RELAXATION',
            basePercentage: 70,
            relaxations: [
              { claimCode: 'SC', percentageRelaxation: 10 }, // 70 - 10 = 60%
              { claimCode: 'ST', percentageRelaxation: 15 }, // 70 - 15 = 55%
            ],
          },
          sequence: 3,
        },
      ],
    },
    indexRule: {
      rule_name: 'B.Sc. Computational Mathematics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Mathematics marks.',
      components: [compBaseTotal(), compSubjAdd('MAT', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-LSCB',
      programme_name: 'B.Sc. Life Science (Zoology) & Computational Biology',
      short_name: 'B.Sc. Life Sci & CB',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Life Science & Computational Biology',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 18)',
    },
    eligibility: {
      rule_name: 'B.Sc. Life Science & Computational Biology Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Biology as one of the subjects.',
      conditions: [condSubjExists('BIO', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Life Science & Computational Biology Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Biology marks.',
      components: [compBaseTotal(), compSubjAdd('BIO', 2, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-HMCS',
      programme_name: 'B.Sc. Hotel Management and Catering Science',
      short_name: 'B.Sc. HMCS',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Hotel Management and Catering Science',
      is_professional_programme: true,
      subject_specific_index_required: false,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 18)',
    },
    eligibility: {
      rule_name: 'B.Sc. Hotel Management and Catering Science Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Hotel Management and Catering Science Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total.',
      components: [compBaseTotal()],
    },
  },
  {
    course: {
      programme_code: 'BSC-FTEC',
      programme_name: 'B.Sc. Food Technology',
      short_name: 'B.Sc. Food Tech',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Food Technology',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 18)',
    },
    eligibility: {
      rule_name: 'B.Sc. Food Technology Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with Physics and Chemistry.',
      conditions: [condSubjExists('PHY', 1, 1), condSubjExists('CHE', 1, 2)],
    },
    indexRule: {
      rule_name: 'B.Sc. Food Technology Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying examination total + Physics marks + Chemistry marks.',
      components: [compBaseTotal(), compSubjAdd('PHY', 2, 1), compSubjAdd('CHE', 3, 1)],
    },
  },
  {
    course: {
      programme_code: 'BSC-PSYN',
      programme_name: 'B.Sc. Psychology and Neurosciences',
      short_name: 'B.Sc. Psy & Neuro',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Psychology and Neurosciences',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 18)',
    },
    eligibility: {
      rule_name: 'B.Sc. Psychology and Neurosciences Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Minimum 50% aggregate in Plus Two / equivalent.',
      conditions: [condMinPct(50, 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Psychology and Neurosciences Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying total + 15% Psychology marks OR 10% Biology marks (if both studied, consider only 15% Psychology).',
      components: [
        compBaseTotal(),
        compConditionalBonus('PSYCHOLOGY_OR_BIOLOGY_PRIORITY_WEIGHTAGE', ['PSY', 'BIO'], null, 2, {
          priorityOrder: [
            { subjectCode: 'PSY', percentageOfMarks: 15 },
            { subjectCode: 'BIO', percentageOfMarks: 10 },
          ],
          mutuallyExclusive: true,
          requiresAdminEngineExtension: true,
        }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSC-GIRS',
      programme_name: 'B.Sc. Geoinformatics and Remote Sensing',
      short_name: 'B.Sc. Geoinformatics',
      programme_level: 'UG',
      category_code: 'SCIENCE',
      faculty_group: 'Faculty of Science',
      award_title: 'B.Sc. (Honours) Geoinformatics and Remote Sensing',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7A (p. 18)',
    },
    eligibility: {
      rule_name: 'B.Sc. Geoinformatics and Remote Sensing Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Pass in Plus Two with any one of Geography, Geology, Mathematics, Statistics, Computer Science, or Computer Applications.',
      conditions: [
        condSubjExists('GEOG', 1, 1),
        condSubjExists('GEO', 2, 1),
        condSubjExists('MAT', 3, 1),
        condSubjExists('STAT', 4, 1),
        condSubjExists('CS', 5, 1),
        condSubjExists('CA', 6, 1),
      ],
    },
    indexRule: {
      rule_name: 'B.Sc. Geoinformatics and Remote Sensing Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7A: Qualifying total + 20% of marks in eligible relevant subject (Geography/Geology/Maths/Stats/CS/CA).',
      components: [
        compBaseTotal(),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['GEOG', 'GEO', 'MAT', 'STAT', 'CS', 'CA'], null, 2, {
          multiplier: 0.2,
        }),
      ],
    },
  },

  // =========================================================================
  // B. FACULTY OF TECHNOLOGY (7 Programmes)
  // =========================================================================
  {
    course: {
      programme_code: 'BSC-CS',
      programme_name: 'B.Sc. Computer Science',
      short_name: 'B.Sc. CS',
      programme_level: 'UG',
      category_code: 'COMPUTER_TECH',
      faculty_group: 'Faculty of Technology',
      award_title: 'B.Sc. (Honours) Computer Science',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7B (p. 19)',
    },
    eligibility: {
      rule_name: 'B.Sc. Computer Science Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Pass in Plus Two with Mathematics / Computer Science / Informatics Practices.',
      conditions: [
        condSubjExists('MAT', 1, 1),
        condSubjExists('CS', 2, 1),
        condSubjExists('IP', 3, 1),
      ],
    },
    indexRule: {
      rule_name: 'B.Sc. Computer Science Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Qualifying total + Mathematics marks + 20% Computer Science/Electronics marks.',
      components: [
        compBaseTotal(),
        compSubjAdd('MAT', 2, 1),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['CS', 'ELX'], null, 3, { multiplier: 0.2, applyOnlyIfStudied: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'IMSC-CS-AIML',
      programme_name: 'Integrated M.Sc. Computer Science (Artificial Intelligence and Machine Learning)',
      short_name: 'Int. M.Sc. CS (AI&ML)',
      programme_level: 'INTEGRATED',
      category_code: 'COMPUTER_TECH',
      faculty_group: 'Faculty of Technology',
      duration_years: 5,
      duration_semesters: 10,
      award_title: 'Integrated M.Sc. Computer Science (AI & ML)',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7B (p. 19)',
    },
    eligibility: {
      rule_name: 'Integrated M.Sc. CS (AI & ML) Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Pass in Plus Two in Science stream with Mathematics.',
      conditions: [condStream('SCIENCE', 1, 1), condSubjExists('MAT', 1, 2)],
    },
    indexRule: {
      rule_name: 'Integrated M.Sc. CS (AI & ML) Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Qualifying total + Mathematics marks + 20% Computer Science/Electronics marks.',
      components: [
        compBaseTotal(),
        compSubjAdd('MAT', 2, 1),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['CS', 'ELX'], null, 3, { multiplier: 0.2, applyOnlyIfStudied: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BCA',
      programme_name: 'Bachelor of Computer Applications (BCA)',
      short_name: 'BCA',
      programme_level: 'UG',
      category_code: 'COMPUTER_TECH',
      faculty_group: 'Faculty of Technology',
      award_title: 'BCA (Honours)',
      is_professional_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7B (p. 19)',
    },
    eligibility: {
      rule_name: 'BCA Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Pass in Plus Two with Mathematics, Computer Science, Computer Applications, or Informatics Practices.',
      conditions: [
        condSubjExists('MAT', 1, 1),
        condSubjExists('CS', 2, 1),
        condSubjExists('CA', 3, 1),
        condSubjExists('IP', 4, 1),
      ],
    },
    indexRule: {
      rule_name: 'BCA Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Qualifying total + Mathematics marks + 20% Computer Science/Electronics marks.',
      components: [
        compBaseTotal(),
        compSubjAdd('MAT', 2, 1),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['CS', 'ELX'], null, 3, { multiplier: 0.2, applyOnlyIfStudied: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSC-CFD',
      programme_name: 'B.Sc. Costume and Fashion Designing',
      short_name: 'B.Sc. Fashion Design',
      programme_level: 'UG',
      category_code: 'COMPUTER_TECH',
      faculty_group: 'Faculty of Technology',
      award_title: 'B.Sc. (Honours) Costume and Fashion Designing',
      is_professional_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7B (p. 19)',
    },
    eligibility: {
      rule_name: 'B.Sc. Costume and Fashion Designing Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Pass in Plus Two / VHSE / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Costume and Fashion Designing Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Qualifying total + 50 marks weightage for approved VHSE Fashion/Garment specialisation.',
      components: [
        compBaseTotal(),
        compConditionalBonus('VHSE_SPECIALISATION_WEIGHTAGE', [], 50, 2, {
          applicableStream: 'VOCATIONAL',
          bonusMarks: 50,
          requiresAdminEngineExtension: true,
        }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSC-CS-AIML',
      programme_name: 'B.Sc. Computer Science with Artificial Intelligence and Machine Learning',
      short_name: 'B.Sc. CS with AI&ML',
      programme_level: 'UG',
      category_code: 'COMPUTER_TECH',
      faculty_group: 'Faculty of Technology',
      award_title: 'B.Sc. (Honours) CS with AI & ML',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7B (p. 19)',
    },
    eligibility: {
      rule_name: 'B.Sc. CS with AI & ML Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Pass in Plus Two with Mathematics.',
      conditions: [condSubjExists('MAT', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. CS with AI & ML Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Qualifying total + Mathematics marks + 20% Computer Science/Electronics marks.',
      components: [
        compBaseTotal(),
        compSubjAdd('MAT', 2, 1),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['CS', 'ELX'], null, 3, { multiplier: 0.2, applyOnlyIfStudied: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSC-AIML',
      programme_name: 'B.Sc. Artificial Intelligence and Machine Learning',
      short_name: 'B.Sc. AI & ML',
      programme_level: 'UG',
      category_code: 'COMPUTER_TECH',
      faculty_group: 'Faculty of Technology',
      award_title: 'B.Sc. (Honours) AI & ML',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7B (p. 19)',
    },
    eligibility: {
      rule_name: 'B.Sc. AI & ML Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Pass in Plus Two with Mathematics.',
      conditions: [condSubjExists('MAT', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. AI & ML Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Qualifying total + Mathematics marks + 20% Computer Science/Electronics marks.',
      components: [
        compBaseTotal(),
        compSubjAdd('MAT', 2, 1),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['CS', 'ELX'], null, 3, { multiplier: 0.2, applyOnlyIfStudied: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSC-CYBS',
      programme_name: 'B.Sc. Cyber Security',
      short_name: 'B.Sc. Cyber Security',
      programme_level: 'UG',
      category_code: 'COMPUTER_TECH',
      faculty_group: 'Faculty of Technology',
      award_title: 'B.Sc. (Honours) Cyber Security',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7B (p. 19)',
    },
    eligibility: {
      rule_name: 'B.Sc. Cyber Security Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Pass in Plus Two with Mathematics.',
      conditions: [condSubjExists('MAT', 1, 1)],
    },
    indexRule: {
      rule_name: 'B.Sc. Cyber Security Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7B: Qualifying total + Mathematics marks + 20% CS/Electronics/IP/CA/IT marks.',
      components: [
        compBaseTotal(),
        compSubjAdd('MAT', 2, 1),
        compConditionalBonus('BEST_OF_SUBJECTS_ADDITION', ['CS', 'ELX', 'IP', 'CA', 'IT'], null, 3, { multiplier: 0.2, applyOnlyIfStudied: true }),
      ],
    },
  },

  // =========================================================================
  // C. FACULTY OF HUMANITIES (7 Programmes)
  // =========================================================================
  {
    course: {
      programme_code: 'BA-ECO',
      programme_name: 'B.A. Economics',
      short_name: 'B.A. Economics',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Humanities',
      award_title: 'B.A. (Honours) Economics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7C (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. Economics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Economics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Qualifying examination total + 25% of Economics marks (where studied).',
      components: [compBaseTotal(), compSubjPctOfMarks('ECO', 25, 2, true)],
    },
  },
  {
    course: {
      programme_code: 'BA-DECO',
      programme_name: 'B.A. Development Economics',
      short_name: 'B.A. Dev. Economics',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Humanities',
      award_title: 'B.A. (Honours) Development Economics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7C (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. Development Economics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Development Economics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Qualifying examination total + 25% of Economics marks (where studied).',
      components: [compBaseTotal(), compSubjPctOfMarks('ECO', 25, 2, true)],
    },
  },
  {
    course: {
      programme_code: 'BA-AIH',
      programme_name: 'B.A. Arabic and Islamic History',
      short_name: 'B.A. Arabic & IH',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Humanities',
      award_title: 'B.A. (Honours) Arabic and Islamic History',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7C (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. Arabic and Islamic History Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Arabic and Islamic History Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Qualifying total + 50 marks for candidates who studied Arabic or Islamic History.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['ARA', 'ISL_HIS'], 50, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BA-UIH',
      programme_name: 'B.A. Urdu and Islamic History',
      short_name: 'B.A. Urdu & IH',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Humanities',
      award_title: 'B.A. (Honours) Urdu and Islamic History',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7C (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. Urdu and Islamic History Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Urdu and Islamic History Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Qualifying total + 50 marks for candidates who studied Urdu or Islamic History.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['URD', 'ISL_HIS'], 50, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BA-HIS',
      programme_name: 'B.A. History',
      short_name: 'B.A. History',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Humanities',
      award_title: 'B.A. (Honours) History',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7C (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. History Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. History Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Qualifying total + 50 marks for candidates who studied History.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['HIS'], 50, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BA-PHI',
      programme_name: 'B.A. Philosophy',
      short_name: 'B.A. Philosophy',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Humanities',
      award_title: 'B.A. (Honours) Philosophy',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7C (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. Philosophy Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Philosophy Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Qualifying total + 50 marks for candidates who studied Logic or Psychology.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['LOG', 'PSY'], 50, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BSW',
      programme_name: 'Bachelor of Social Work (BSW)',
      short_name: 'BSW',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Humanities',
      award_title: 'BSW (Honours)',
      is_professional_programme: true,
      subject_specific_index_required: false,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7C (p. 20)',
    },
    eligibility: {
      rule_name: 'BSW Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Minimum 45% aggregate in Plus Two / equivalent.',
      conditions: [condMinPct(45, 1, 1)],
    },
    indexRule: {
      rule_name: 'BSW Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7C: Qualifying examination total.',
      components: [compBaseTotal()],
    },
  },

  // =========================================================================
  // D. FACULTY OF SOCIAL SCIENCES (3 Programmes)
  // =========================================================================
  {
    course: {
      programme_code: 'BA-POL',
      programme_name: 'B.A. Political Science',
      short_name: 'B.A. Pol. Science',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Social Sciences',
      award_title: 'B.A. (Honours) Political Science',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7D (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. Political Science Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7D: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Political Science Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7D: Qualifying total + 50 marks for candidates who studied Political Science or Civics.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['POL', 'CIV'], 50, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BA-SS-HIS',
      programme_name: 'B.A. Social Science – History',
      short_name: 'B.A. Soc. Sci (His)',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Social Sciences',
      award_title: 'B.A. (Honours) Social Science – History',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7D (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. Social Science – History Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7D: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Social Science – History Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7D: Qualifying total + 50 marks for candidates who studied History.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['HIS'], 50, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BA-SS-ECO',
      programme_name: 'B.A. Social Science – Economics',
      short_name: 'B.A. Soc. Sci (Eco)',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Social Sciences',
      award_title: 'B.A. (Honours) Social Science – Economics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7D (p. 20)',
    },
    eligibility: {
      rule_name: 'B.A. Social Science – Economics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7D: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Social Science – Economics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7D: Qualifying total + 50 marks for candidates who studied Economics.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['ECO'], 50, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },

  // =========================================================================
  // E. FACULTY OF LANGUAGES AND LITERATURE (9 Programmes)
  // =========================================================================
  languageProgrammeEntry('BA-MAL', 'B.A. Malayalam', 'B.A. Malayalam', 'MAL', 'Add 20 marks where Malayalam was studied as optional.'),
  languageProgrammeEntry('BA-HIN', 'B.A. Hindi', 'B.A. Hindi', 'HIN', 'Add 20 marks where Hindi was studied as optional.'),
  languageProgrammeEntry('BA-SAN', 'B.A. Sanskrit', 'B.A. Sanskrit', 'SAN', 'Add 20 marks where Sanskrit was studied as optional.'),
  languageProgrammeEntry('BA-KAN', 'B.A. Kannada', 'B.A. Kannada', 'KAN', 'Add 20 marks where Kannada was studied as optional.'),
  languageProgrammeEntry('BA-ARA', 'B.A. Arabic', 'B.A. Arabic', 'ARA', 'Add 20 marks where Arabic was studied as optional.'),
  {
    course: {
      programme_code: 'BA-AFU',
      programme_name: 'B.A. Afsal-Ul-Ulama',
      short_name: 'B.A. Afsal-Ul-Ulama',
      programme_level: 'UG',
      category_code: 'LANGUAGES',
      faculty_group: 'Faculty of Languages and Literature',
      award_title: 'B.A. (Honours) Afsal-Ul-Ulama',
      is_language_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7E (p. 21)',
    },
    eligibility: {
      rule_name: 'B.A. Afsal-Ul-Ulama Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7E: Pass in Plus Two / Afsal-Ul-Ulama Preliminary / equivalent (verify prospectus Afsal-Ul-Ulama exceptions).',
      conditions: [
        condQualPass(1, 1),
        {
          condition_group: 2,
          condition_type: 'CUSTOM',
          operator: 'EXISTS',
          subject_code: null,
          expected_value: null,
          configuration: {
            templateCode: 'EQUIVALENT_QUALIFICATION_ACCEPTED',
            acceptedQualifications: ['Afsal-Ul-Ulama Preliminary', 'Higher Secondary (Plus Two)', 'VHSE'],
          },
          sequence: 1,
        },
      ],
    },
    indexRule: {
      rule_name: 'B.A. Afsal-Ul-Ulama Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7E: Qualifying total + twice Arabic marks (+ 20 if studied as optional).',
      components: [
        compBaseTotal(),
        compSubjAdd('ARA', 2, 2),
        compConditionalBonus('OPTIONAL_LANGUAGE_BONUS', ['ARA'], 20, 3, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  languageProgrammeEntry('BA-FHIN', 'B.A. Functional Hindi', 'B.A. Functional Hindi', 'HIN', 'Add 20 marks where Hindi was studied as optional.'),
  languageProgrammeEntry('BA-ENG', 'B.A. English', 'B.A. English', 'ENG', 'Add 20 marks where English was studied as optional.'),
  {
    course: {
      programme_code: 'BA-FENG',
      programme_name: 'B.A. Functional English',
      short_name: 'B.A. Functional Eng',
      programme_level: 'UG',
      category_code: 'LANGUAGES',
      faculty_group: 'Faculty of Languages and Literature',
      award_title: 'B.A. (Honours) Functional English',
      is_language_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7E (p. 21)',
    },
    eligibility: {
      rule_name: 'B.A. Functional English Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7E: Pass in Plus Two / VHSE / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Functional English Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7E: Qualifying total + twice English marks + 20 marks weightage for Communicative/Functional English/Journalism/Media Studies.',
      components: [
        compBaseTotal(),
        compSubjAdd('ENG', 2, 2),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['COM_ENG', 'JOUR'], 20, 3, { requiresAdminEngineExtension: true }),
      ],
    },
  },

  // =========================================================================
  // F. FACULTY OF COMMERCE AND MANAGEMENT STUDIES (13 Programmes)
  // =========================================================================
  {
    course: {
      programme_code: 'BCOM-FIN',
      programme_name: 'B.Com. Finance',
      short_name: 'B.Com. Finance',
      programme_level: 'UG',
      category_code: 'COMMERCE',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'B.Com. (Honours) Finance',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: bcomEligibility('B.Com. Finance'),
    indexRule: bcomIndex('B.Com. Finance'),
  },
  {
    course: {
      programme_code: 'BCOM-COOP',
      programme_name: 'B.Com. Co-operation',
      short_name: 'B.Com. Co-operation',
      programme_level: 'UG',
      category_code: 'COMMERCE',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'B.Com. (Honours) Co-operation',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: bcomEligibility('B.Com. Co-operation'),
    indexRule: bcomIndex('B.Com. Co-operation'),
  },
  {
    course: {
      programme_code: 'BCOM-MKT',
      programme_name: 'B.Com. Marketing',
      short_name: 'B.Com. Marketing',
      programme_level: 'UG',
      category_code: 'COMMERCE',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'B.Com. (Honours) Marketing',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: bcomEligibility('B.Com. Marketing'),
    indexRule: bcomIndex('B.Com. Marketing'),
  },
  {
    course: {
      programme_code: 'BCOM-CA',
      programme_name: 'B.Com. Computer Application',
      short_name: 'B.Com. CA',
      programme_level: 'UG',
      category_code: 'COMMERCE',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'B.Com. (Honours) Computer Application',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: bcomEligibility('B.Com. Computer Application'),
    indexRule: bcomIndex('B.Com. Computer Application'),
  },
  {
    course: {
      programme_code: 'BCOM-LOG',
      programme_name: 'B.Com. Logistics',
      short_name: 'B.Com. Logistics',
      programme_level: 'UG',
      category_code: 'COMMERCE',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'B.Com. (Honours) Logistics',
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: bcomEligibility('B.Com. Logistics'),
    indexRule: bcomIndex('B.Com. Logistics'),
  },
  {
    course: {
      programme_code: 'BTTM',
      programme_name: 'Bachelor of Tourism and Travel Management (BTTM)',
      short_name: 'BTTM',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'BTTM (Honours)',
      is_professional_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: {
      rule_name: 'BTTM Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Minimum 50% aggregate in Plus Two / equivalent.',
      conditions: [condMinPct(50, 1, 1)],
    },
    indexRule: {
      rule_name: 'BTTM Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Qualifying total + 75 marks if Tourism was studied at Higher Secondary level (including VHSE/CBSE).',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['TOUR'], 75, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BBA',
      programme_name: 'Bachelor of Business Administration (BBA)',
      short_name: 'BBA',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'BBA (Honours)',
      is_professional_programme: true,
      subject_specific_index_required: false,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: {
      rule_name: 'BBA Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'BBA Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Qualifying examination total only.',
      components: [compBaseTotal()],
    },
  },
  {
    course: {
      programme_code: 'BBA-TTM',
      programme_name: 'BBA (Tourism and Travel Management)',
      short_name: 'BBA (TTM)',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'BBA (Honours) TTM',
      is_professional_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: {
      rule_name: 'BBA (TTM) Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: bcomIndex('BBA (TTM)'),
  },
  {
    course: {
      programme_code: 'BBA-RM',
      programme_name: 'BBA Retail Management',
      short_name: 'BBA Retail Mgmt',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'BBA (Honours) Retail Management',
      is_professional_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 22)',
    },
    eligibility: {
      rule_name: 'BBA Retail Management Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: bcomIndex('BBA Retail Management'),
  },
  {
    course: {
      programme_code: 'BBA-AH',
      programme_name: 'BBA Aviation and Hospitality',
      short_name: 'BBA Aviation & Hosp.',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'BBA (Honours) Aviation and Hospitality',
      is_professional_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 23)',
    },
    eligibility: {
      rule_name: 'BBA Aviation and Hospitality Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'BBA Aviation and Hospitality Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Qualifying total + 75 marks for specified VHSE/CBSE Travel & Tourism or Catering & Hospitality qualifications.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['TOUR', 'CATER'], 75, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BBA-AAM',
      programme_name: 'BBA Aviation and Airport Management',
      short_name: 'BBA Aviation & Airport',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'BBA (Honours) Aviation and Airport Management',
      is_professional_programme: true,
      subject_specific_index_required: false,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 23)',
    },
    eligibility: {
      rule_name: 'BBA Aviation and Airport Management Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Minimum 45% aggregate in Plus Two / equivalent.',
      conditions: [condMinPct(45, 1, 1)],
    },
    indexRule: {
      rule_name: 'BBA Aviation and Airport Management Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Qualifying examination total only.',
      components: [compBaseTotal()],
    },
  },
  {
    course: {
      programme_code: 'BBA-HA',
      programme_name: 'BBA Hospital Administration',
      short_name: 'BBA Hospital Admin',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'BBA (Honours) Hospital Administration',
      is_professional_programme: true,
      subject_specific_index_required: false,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 23)',
    },
    eligibility: {
      rule_name: 'BBA Hospital Administration Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'BBA Hospital Administration Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Qualifying examination total only.',
      components: [compBaseTotal()],
    },
  },
  {
    course: {
      programme_code: 'BBA-LOG',
      programme_name: 'BBA Logistics',
      short_name: 'BBA Logistics',
      programme_level: 'UG',
      category_code: 'TOURISM_MGMT',
      faculty_group: 'Faculty of Commerce and Management Studies',
      award_title: 'BBA (Honours) Logistics',
      is_professional_programme: true,
      subject_specific_index_required: false,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7F (p. 23)',
    },
    eligibility: {
      rule_name: 'BBA Logistics Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'BBA Logistics Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7F: Qualifying examination total only.',
      components: [compBaseTotal()],
    },
  },

  // =========================================================================
  // G. FACULTY OF COMMUNICATION (1 Programme)
  // =========================================================================
  {
    course: {
      programme_code: 'BMC',
      programme_name: 'Bachelor of Multimedia and Communication',
      short_name: 'BMC',
      programme_level: 'UG',
      category_code: 'HUMANITIES',
      faculty_group: 'Faculty of Communication',
      award_title: 'BMC (Honours)',
      is_professional_programme: true,
      subject_specific_index_required: true,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7G (p. 23)',
    },
    eligibility: {
      rule_name: 'BMC Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7G: Pass in Plus Two / equivalent recognised examination.',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'BMC Index Formula (FYUGP 2025-26)',
      description: 'Prospectus Sec 7G: Qualifying examination total + 10 marks for Journalism as an optional subject.',
      components: [
        compBaseTotal(),
        compConditionalBonus('SUBJECT_STUDIED_FIXED_BONUS', ['JOUR'], 10, 2, { requiresAdminEngineExtension: true }),
      ],
    },
  },

  // =========================================================================
  // H. FACULTY OF FINE ARTS (2 Programmes — Non-CAP, College Aptitude 50:50)
  // =========================================================================
  {
    course: {
      programme_code: 'BA-CMUS',
      programme_name: 'B.A. Carnatic Music',
      short_name: 'B.A. Carnatic Music',
      programme_level: 'UG',
      category_code: 'FINE_ARTS',
      faculty_group: 'Faculty of Fine Arts',
      award_title: 'B.A. (Honours) Carnatic Music',
      default_cap_participation: false,
      admission_route_type: 'COLLEGE_APTITUDE',
      subject_specific_index_required: false,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7H (p. 24)',
    },
    eligibility: {
      rule_name: 'B.A. Carnatic Music Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7H: Pass in Plus Two / equivalent + mandatory college aptitude test (Non-CAP admission route).',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Carnatic Music Aptitude Index (50:50 — Admin Review)',
      description: 'Prospectus Sec 7H: Outside CAP. 50:50 ratio between qualifying examination marks and college aptitude test score. Kept in DRAFT until aptitude test score input is integrated.',
      status: 'DRAFT',
      components: [
        compBaseTotal(),
        compConditionalBonus('APTITUDE_TEST_50_50_NON_CAP', [], null, 2, {
          qualifyingWeightRatio: 0.5,
          aptitudeTestWeightRatio: 0.5,
          outsideCap: true,
          requiresAdminReview: true,
        }),
      ],
    },
  },
  {
    course: {
      programme_code: 'BA-BHAR',
      programme_name: 'B.A. Bharathanatyam',
      short_name: 'B.A. Bharathanatyam',
      programme_level: 'UG',
      category_code: 'FINE_ARTS',
      faculty_group: 'Faculty of Fine Arts',
      award_title: 'B.A. (Honours) Bharathanatyam',
      default_cap_participation: false,
      admission_route_type: 'COLLEGE_APTITUDE',
      subject_specific_index_required: false,
      official_reference: 'KU FYUGP Prospectus 2025-26 Sec 7H (p. 24)',
    },
    eligibility: {
      rule_name: 'B.A. Bharathanatyam Eligibility (FYUGP 2025-26)',
      description: 'Prospectus Sec 7H: Pass in Plus Two / equivalent + mandatory college aptitude test (Non-CAP admission route).',
      conditions: [condQualPass(1, 1)],
    },
    indexRule: {
      rule_name: 'B.A. Bharathanatyam Aptitude Index (50:50 — Admin Review)',
      description: 'Prospectus Sec 7H: Outside CAP. 50:50 ratio between qualifying examination marks and college aptitude test score. Kept in DRAFT until aptitude test score input is integrated.',
      status: 'DRAFT',
      components: [
        compBaseTotal(),
        compConditionalBonus('APTITUDE_TEST_50_50_NON_CAP', [], null, 2, {
          qualifyingWeightRatio: 0.5,
          aptitudeTestWeightRatio: 0.5,
          outsideCap: true,
          requiresAdminReview: true,
        }),
      ],
    },
  },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  KU_UG_PROGRAMMES,
  ADDITIONAL_OFFICIAL_SUBJECTS,

  async up(queryInterface) {
    const now = new Date();
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Idempotently seed additional official Higher Secondary subjects
      for (const subj of ADDITIONAL_OFFICIAL_SUBJECTS) {
        const [existing] = await queryInterface.sequelize.query(
          'SELECT id FROM academic_subjects WHERE subject_code = :code LIMIT 1',
          { replacements: { code: subj.subject_code }, transaction },
        );
        if (existing.length === 0) {
          await queryInterface.bulkInsert(
            'academic_subjects',
            [
              {
                public_id: crypto.randomUUID(),
                subject_code: subj.subject_code,
                subject_name: subj.subject_name,
                subject_category: subj.subject_category,
                is_language: subj.is_language,
                language_type: subj.language_type,
                display_order: subj.display_order,
                is_active: true,
                created_at: now,
                updated_at: now,
              },
            ],
            { transaction },
          );
        }
      }

      // 2. Load lookup maps dynamically (never invent FK IDs)
      const [categories] = await queryInterface.sequelize.query(
        'SELECT id, code FROM programme_categories',
        { transaction },
      );
      const categoryMap = new Map(categories.map((c) => [c.code, c.id]));

      const [subjects] = await queryInterface.sequelize.query(
        'SELECT id, subject_code FROM academic_subjects',
        { transaction },
      );
      const subjectMap = new Map(subjects.map((s) => [s.subject_code, s.id]));

      // 3. Seed courses, eligibility rules, and index rules
      for (const entry of KU_UG_PROGRAMMES) {
        const c = entry.course;
        const categoryId = categoryMap.get(c.category_code);
        if (!categoryId) {
          throw new Error(`Programme category code not found: ${c.category_code}`);
        }

        // 3a. Course (idempotent by programme_code)
        let [existingCourse] = await queryInterface.sequelize.query(
          'SELECT id FROM courses WHERE programme_code = :code LIMIT 1',
          { replacements: { code: c.programme_code }, transaction },
        );
        if (existingCourse.length === 0) {
          await queryInterface.bulkInsert(
            'courses',
            [
              {
                public_id: crypto.randomUUID(),
                programme_code: c.programme_code,
                programme_name: c.programme_name,
                short_name: c.short_name || null,
                programme_level: c.programme_level || 'UG',
                programme_category_id: categoryId,
                faculty_group: c.faculty_group || null,
                duration_years: c.duration_years || 4,
                duration_semesters: c.duration_semesters || 8,
                award_title: c.award_title || null,
                description: c.official_reference || null,
                default_cap_participation: c.default_cap_participation !== false,
                admission_route_type: c.admission_route_type || 'CAP',
                eligibility_profile_required: true,
                subject_specific_index_required: Boolean(c.subject_specific_index_required),
                is_language_programme: Boolean(c.is_language_programme),
                is_professional_programme: Boolean(c.is_professional_programme),
                official_reference: c.official_reference || null,
                status: 'ACTIVE',
                created_at: now,
                updated_at: now,
              },
            ],
            { transaction },
          );
          [existingCourse] = await queryInterface.sequelize.query(
            'SELECT id FROM courses WHERE programme_code = :code LIMIT 1',
            { replacements: { code: c.programme_code }, transaction },
          );
        }
        const courseId = existingCourse[0].id;

        // 3b. Course Eligibility Rule + Conditions (idempotent)
        const elig = entry.eligibility;
        const [existingElig] = await queryInterface.sequelize.query(
          'SELECT id FROM course_eligibility_rules WHERE course_id = :courseId AND rule_name = :ruleName LIMIT 1',
          { replacements: { courseId, ruleName: elig.rule_name }, transaction },
        );
        if (existingElig.length === 0) {
          const eligPublicId = crypto.randomUUID();
          await queryInterface.bulkInsert(
            'course_eligibility_rules',
            [
              {
                public_id: eligPublicId,
                course_id: courseId,
                rule_name: elig.rule_name,
                description: elig.description || null,
                version: 1,
                status: elig.status || 'ACTIVE',
                created_at: now,
                updated_at: now,
              },
            ],
            { transaction },
          );
          const [insertedElig] = await queryInterface.sequelize.query(
            'SELECT id FROM course_eligibility_rules WHERE public_id = :publicId LIMIT 1',
            { replacements: { publicId: eligPublicId }, transaction },
          );
          const eligibilityRuleId = insertedElig[0].id;

          const condRows = elig.conditions.map((cond) => {
            const subjectId = cond.subject_code ? subjectMap.get(cond.subject_code) : null;
            if (cond.subject_code && !subjectId) {
              throw new Error(`Subject code not found: ${cond.subject_code}`);
            }
            return {
              public_id: crypto.randomUUID(),
              eligibility_rule_id: eligibilityRuleId,
              condition_group: cond.condition_group,
              condition_type: cond.condition_type,
              operator: cond.operator,
              subject_id: subjectId,
              expected_value: cond.expected_value,
              logical_operator: 'AND',
              configuration: cond.configuration ? JSON.stringify(cond.configuration) : null,
              sequence: cond.sequence,
              status: 'ACTIVE',
              created_at: now,
              updated_at: now,
            };
          });
          if (condRows.length > 0) {
            await queryInterface.bulkInsert('course_eligibility_conditions', condRows, { transaction });
          }
        }

        // 3c. Course Index Calculation Rule + Components (idempotent)
        const idx = entry.indexRule;
        const [existingIdx] = await queryInterface.sequelize.query(
          'SELECT id FROM course_index_rules WHERE course_id = :courseId AND board_id IS NULL AND rule_name = :ruleName LIMIT 1',
          { replacements: { courseId, ruleName: idx.rule_name }, transaction },
        );
        if (existingIdx.length === 0) {
          const idxPublicId = crypto.randomUUID();
          await queryInterface.bulkInsert(
            'course_index_rules',
            [
              {
                public_id: idxPublicId,
                course_id: courseId,
                board_id: null,
                qualification_name: 'Higher Secondary (Plus Two)',
                rule_name: idx.rule_name,
                description: idx.description || null,
                version: 1,
                status: idx.status || 'ACTIVE',
                precision_scale: 4,
                rounding_mode: 'HALF_UP',
                created_at: now,
                updated_at: now,
              },
            ],
            { transaction },
          );
          const [insertedIdx] = await queryInterface.sequelize.query(
            'SELECT id FROM course_index_rules WHERE public_id = :publicId LIMIT 1',
            { replacements: { publicId: idxPublicId }, transaction },
          );
          const indexRuleId = insertedIdx[0].id;

          const compRows = idx.components.map((comp) => {
            const subjectId = comp.subject_code ? subjectMap.get(comp.subject_code) : null;
            if (comp.subject_code && !subjectId) {
              throw new Error(`Subject code not found for index component: ${comp.subject_code}`);
            }
            return {
              public_id: crypto.randomUUID(),
              index_rule_id: indexRuleId,
              component_type: comp.component_type,
              subject_id: subjectId,
              operation: comp.operation,
              multiplier: comp.multiplier ?? null,
              percentage: comp.percentage ?? null,
              fixed_value: comp.fixed_value ?? null,
              sequence: comp.sequence,
              configuration: comp.configuration ? JSON.stringify(comp.configuration) : null,
              status: 'ACTIVE',
              created_at: now,
              updated_at: now,
            };
          });
          if (compRows.length > 0) {
            await queryInterface.bulkInsert('course_index_components', compRows, { transaction });
          }
        }
      }

      // Attach UG admission_type_id to seeded rules when UG stream exists
      const [ugTypeRows] = await queryInterface.sequelize.query(
        "SELECT id FROM admission_types WHERE code = 'UG' LIMIT 1",
        { transaction },
      );
      if (ugTypeRows.length > 0) {
        const ugTypeId = ugTypeRows[0].id;
        await queryInterface.sequelize.query(
          'UPDATE course_eligibility_rules SET admission_type_id = :ugTypeId WHERE admission_type_id IS NULL',
          { replacements: { ugTypeId }, transaction },
        );
        await queryInterface.sequelize.query(
          'UPDATE course_index_rules SET admission_type_id = :ugTypeId WHERE admission_type_id IS NULL',
          { replacements: { ugTypeId }, transaction },
        );
      }

      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },

  async down(queryInterface) {
    // Non-destructive rollback: only removes rules created by this seeder; never deletes referenced courses/applications
    const ruleNamesElig = KU_UG_PROGRAMMES.map((p) => p.eligibility.rule_name);
    const ruleNamesIdx = KU_UG_PROGRAMMES.map((p) => p.indexRule.rule_name);
    await queryInterface.bulkDelete('course_eligibility_rules', { rule_name: ruleNamesElig });
    await queryInterface.bulkDelete('course_index_rules', { rule_name: ruleNamesIdx });
  },
};
