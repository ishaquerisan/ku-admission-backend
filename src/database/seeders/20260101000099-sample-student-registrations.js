'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

/**
 * SAMPLE DATA ONLY — Safe to DELETE before Production deployment!
 *
 * Sample 200 Complete & Paid Student Registrations Seeder
 * Target Window: application_window_configs.public_id = '84318286-6321-4a5a-a7bb-3da489790449'
 *
 * Seeds (idempotently, inside a transaction) 200 complete student registrations across:
 *   - All reservation categories (OPEN, SEBC-ETB, SEBC-MU, SEBC-LC, SEBC-OBX, SEBC-OBH, SC, ST, EWS)
 *   - Diverse weightage & special category claims (NSS, NCC, SPC, SCOUTS_GUIDES, PWD, SPORTS, ARTS)
 *   - All 4 active Education Boards (KERALA_DHSE, KERALA_VHSE, CBSE, CISCE_ISC)
 *   - All Academic Streams (Science, Commerce, Humanities, Vocational)
 *   - Full linked records: users, user_roles, student_profiles, student_addresses,
 *     applications (COMPLETED / PAID / 100%), application_academic_records, application_subject_marks,
 *     application_claims, application_documents, application_option_preferences,
 *     application_declarations, application_payments (SUCCESS — SC/ST ₹150, General ₹400),
 *     application_status_history, and student_notifications.
 */

const TARGET_WINDOW_PUBLIC_ID = '84318286-6321-4a5a-a7bb-3da489790449';
const TOTAL_STUDENTS = 200;

// Deterministic PRNG (Mulberry32) so seeded sample data is varied yet reproducible
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FEMALE_FIRST_NAMES = [
  'Aishwarya', 'Ananya', 'Aparna', 'Archana', 'Aswathy', 'Athira', 'Devika', 'Diya',
  'Fathima', 'Gopika', 'Hana', 'Haritha', 'Keerthana', 'Lakshmi', 'Malavika', 'Meera',
  'Nandana', 'Neha', 'Niveditha', 'Parvathy', 'Riya', 'Sana', 'Sandra', 'Shilpa',
  'Sreelakshmi', 'Swathi', 'Varsha', 'Vismaya', 'Zoya', 'Aleena',
];

const MALE_FIRST_NAMES = [
  'Aadhi', 'Abhinav', 'Adarsh', 'Adithya', 'Ajmal', 'Akhil', 'Albin', 'Amal',
  'Anand', 'Arjun', 'Aswin', 'Basil', 'Bibin', 'Deepak', 'Faisal', 'Gokul',
  'Harish', 'Irfan', 'Jithin', 'Karthik', 'Kiran', 'Midhun', 'Muhammed', 'Nikhil',
  'Pranav', 'Rahul', 'Rishabh', 'Rohan', 'Salman', 'Sreerag', 'Vishnu', 'Yadu',
];

const LAST_NAMES = [
  'Nair', 'Menon', 'Pillai', 'Varma', 'Krishnan', 'Rajan', 'Kumar', 'Babu',
  'Joseph', 'Thomas', 'Mathew', 'George', 'Varghese', 'Antony', 'Sebastian',
  'Rahman', 'Koya', 'Hameed', 'Latheef', 'Shareef', 'P.K.', 'K.V.', 'M.P.',
  'C.H.', 'T.P.', 'E.K.', 'N.V.', 'S.R.', 'Balan', 'Mohan',
];

const KERALA_LOCATIONS = [
  { district: 'Kannur', taluk: 'Kannur', locality: 'Thavakkara', postOffice: 'Civil Station', pin: '670002' },
  { district: 'Kannur', taluk: 'Thalassery', locality: 'Dharmadam', postOffice: 'Dharmadam', pin: '670106' },
  { district: 'Kannur', taluk: 'Payyanur', locality: 'Edat', postOffice: 'Edat', pin: '670327' },
  { district: 'Kannur', taluk: 'Taliparamba', locality: 'Pattuvam', postOffice: 'Pattuvam', pin: '670143' },
  { district: 'Kannur', taluk: 'Iritty', locality: 'Edathotty', postOffice: 'Kakkayangad', pin: '670673' },
  { district: 'Kannur', taluk: 'Thalassery', locality: 'Kuthuparamba', postOffice: 'Kuthuparamba', pin: '670643' },
  { district: 'Kasaragod', taluk: 'Kasaragod', locality: 'Vidyanagar', postOffice: 'Vidyanagar', pin: '671123' },
  { district: 'Kasaragod', taluk: 'Hosdurg', locality: 'Kanhangad', postOffice: 'Kanhangad', pin: '671315' },
  { district: 'Kasaragod', taluk: 'Hosdurg', locality: 'Nileshwaram', postOffice: 'Nileshwar', pin: '671314' },
  { district: 'Wayanad', taluk: 'Mananthavady', locality: 'Nallurnad', postOffice: 'Nallurnad', pin: '670645' },
  { district: 'Wayanad', taluk: 'Vythiri', locality: 'Kalpetta', postOffice: 'Kalpetta', pin: '673121' },
  { district: 'Wayanad', taluk: 'Sulthan Bathery', locality: 'Bathery', postOffice: 'Sulthan Bathery', pin: '673592' },
  { district: 'Kozhikode', taluk: 'Vadakara', locality: 'Vadakara Town', postOffice: 'Vadakara', pin: '673101' },
  { district: 'Kozhikode', taluk: 'Kozhikode', locality: 'Nadakkavu', postOffice: 'Nadakkavu', pin: '673011' },
  { district: 'Malappuram', taluk: 'Tirur', locality: 'Tirur', postOffice: 'Tirur', pin: '676101' },
  { district: 'Thrissur', taluk: 'Thrissur', locality: 'East Fort', postOffice: 'Thrissur', pin: '680005' },
];

const SCHOOLS = [
  'GHSS Pallikunnu, Kannur',
  'GHSS Chala, Kannur',
  'St. Michael\'s AIHSS, Kannur',
  'GHSS Thalassery',
  'Brennen GHSS, Thalassery',
  'GHSS Payyanur',
  'Moothedath HSS, Taliparamba',
  'GHSS Kasaragod',
  'Durga HSS, Kanhangad',
  'GHSS Mananthavady',
  'St. Mary\'s HSS, Sulthan Bathery',
  'Kendriya Vidyalaya, Kannur',
  'Kendriya Vidyalaya, Kasaragod',
  'Chinmaya Vidyalaya, Kannur',
  'Bharatiya Vidya Bhavan, Kannur',
  'Sree Narayana Public School, Thalassery',
];

// Distribution across all reservation categories (sums to 100)
const CATEGORY_PROFILES = [
  { count: 24, primary: 'OPEN', sub: null, certAuthority: null },
  { count: 16, primary: 'SEBC', sub: 'ETB', certAuthority: 'Tahsildar (Non-Creamy Layer)' },
  { count: 14, primary: 'SEBC', sub: 'MU', certAuthority: 'Tahsildar (Non-Creamy Layer)' },
  { count: 6, primary: 'SEBC', sub: 'LC', certAuthority: 'Tahsildar (Non-Creamy Layer)' },
  { count: 5, primary: 'SEBC', sub: 'OBX', certAuthority: 'Tahsildar (Non-Creamy Layer)' },
  { count: 7, primary: 'SEBC', sub: 'OBH', certAuthority: 'Tahsildar (Non-Creamy Layer)' },
  { count: 12, primary: 'SC', sub: null, certAuthority: 'Tahsildar (Community Certificate)' },
  { count: 6, primary: 'ST', sub: null, certAuthority: 'Tahsildar (Community Certificate)' },
  { count: 10, primary: 'EWS', sub: null, certAuthority: 'Village Officer (Income & Asset Certificate)' },
];

const WEIGHTAGE_OPTIONS = [
  { code: 'NSS', authority: 'Directorate of Higher Secondary Education (NSS Cell)' },
  { code: 'NCC', authority: 'NCC Group Headquarters, Kozhikode' },
  { code: 'SPC', authority: 'Kerala Police — Student Police Cadet Directorate' },
  { code: 'SCOUTS_GUIDES', authority: 'Kerala State Bharat Scouts & Guides' },
];

const SPECIAL_CAT_OPTIONS = [
  { code: 'PWD', authority: 'District Medical Board' },
  { code: 'SPORTS', authority: 'Kerala State Sports Council' },
  { code: 'ARTS_CULTURAL', authority: 'Directorate of General Education (Kalolsavam)' },
];

const PAYMENT_METHODS = ['UPI', 'NET_BANKING', 'DEBIT_CARD', 'CREDIT_CARD'];

// Board + Scheme + BoardStream templates (subject codes to pick)
const BOARD_STREAM_TEMPLATES = [
  // Kerala DHSE (most common in Kannur University)
  {
    weight: 22,
    boardCode: 'KERALA_DHSE',
    schemeCode: 'DHSE_PLUS2_2020',
    boardStreamCode: 'KERALA_DHSE_SCIENCE',
    streamGroup: 'SCIENCE_BIO_MAT',
    qualifyingExamName: 'Higher Secondary (Plus Two)',
    subjectSets: [
      ['ENG', 'MAL', 'PHY', 'CHE', 'MAT', 'BIO'],
      ['ENG', 'HIN', 'PHY', 'CHE', 'MAT', 'BIO'],
      ['ENG', 'MAL', 'PHY', 'CHE', 'MAT', 'CS'],
      ['ENG', 'ARA', 'PHY', 'CHE', 'MAT', 'CS'],
    ],
  },
  {
    weight: 18,
    boardCode: 'KERALA_DHSE',
    schemeCode: 'DHSE_PLUS2_2020',
    boardStreamCode: 'KERALA_DHSE_COMMERCE',
    streamGroup: 'COMMERCE',
    qualifyingExamName: 'Higher Secondary (Plus Two)',
    subjectSets: [
      ['ENG', 'MAL', 'ACC', 'BST', 'ECO', 'CS'],
      ['ENG', 'HIN', 'ACC', 'BST', 'ECO', 'MAT'],
      ['ENG', 'ARA', 'ACC', 'BST', 'ECO', 'CS'],
    ],
  },
  {
    weight: 16,
    boardCode: 'KERALA_DHSE',
    schemeCode: 'DHSE_PLUS2_2020',
    boardStreamCode: 'KERALA_DHSE_HUMANITIES',
    streamGroup: 'HUMANITIES',
    qualifyingExamName: 'Higher Secondary (Plus Two)',
    subjectSets: [
      ['ENG', 'MAL', 'HIS', 'POL', 'SOC', 'ECO'],
      ['ENG', 'HIN', 'HIS', 'POL', 'SOC', 'ECO'],
      ['ENG', 'ARA', 'HIS', 'POL', 'SOC', 'ECO'],
    ],
  },
  // Kerala VHSE
  {
    weight: 7,
    boardCode: 'KERALA_VHSE',
    schemeCode: 'VHSE_PLUS2_2020',
    boardStreamCode: 'KERALA_VHSE_SCIENCE',
    streamGroup: 'SCIENCE_BIO_MAT',
    qualifyingExamName: 'Vocational Higher Secondary (VHSE)',
    subjectSets: [['ENG', 'PHY', 'CHE', 'MAT', 'BIO', 'CS']],
  },
  {
    weight: 5,
    boardCode: 'KERALA_VHSE',
    schemeCode: 'VHSE_PLUS2_2020',
    boardStreamCode: 'KERALA_VHSE_VOCATIONAL',
    streamGroup: 'VOCATIONAL',
    qualifyingExamName: 'Vocational Higher Secondary (VHSE)',
    subjectSets: [['ENG', 'ACC', 'BST', 'ECO', 'CS', 'MAT']],
  },
  // CBSE
  {
    weight: 10,
    boardCode: 'CBSE',
    schemeCode: 'CBSE_CLASS12_2020',
    boardStreamCode: 'CBSE_SCIENCE',
    streamGroup: 'SCIENCE_BIO_MAT',
    qualifyingExamName: 'CBSE Senior School Certificate (Class XII)',
    subjectSets: [
      ['ENG', 'PHY', 'CHE', 'MAT', 'CS'],
      ['ENG', 'PHY', 'CHE', 'MAT', 'BIO'],
    ],
  },
  {
    weight: 8,
    boardCode: 'CBSE',
    schemeCode: 'CBSE_CLASS12_2020',
    boardStreamCode: 'CBSE_COMMERCE',
    streamGroup: 'COMMERCE',
    qualifyingExamName: 'CBSE Senior School Certificate (Class XII)',
    subjectSets: [
      ['ENG', 'ACC', 'BST', 'ECO', 'MAT'],
      ['ENG', 'ACC', 'BST', 'ECO', 'CS'],
    ],
  },
  {
    weight: 4,
    boardCode: 'CBSE',
    schemeCode: 'CBSE_CLASS12_2020',
    boardStreamCode: 'CBSE_HUMANITIES',
    streamGroup: 'HUMANITIES',
    qualifyingExamName: 'CBSE Senior School Certificate (Class XII)',
    subjectSets: [['ENG', 'HIS', 'POL', 'SOC', 'ECO']],
  },
  // CISCE ISC
  {
    weight: 4,
    boardCode: 'CISCE_ISC',
    schemeCode: 'CISCE_ISC_2020',
    boardStreamCode: 'CISCE_ISC_SCIENCE',
    streamGroup: 'SCIENCE_BIO_MAT',
    qualifyingExamName: 'CISCE Indian School Certificate (Class XII)',
    subjectSets: [
      ['ENG', 'PHY', 'CHE', 'MAT', 'CS'],
      ['ENG', 'PHY', 'CHE', 'MAT', 'BIO'],
    ],
  },
  {
    weight: 3,
    boardCode: 'CISCE_ISC',
    schemeCode: 'CISCE_ISC_2020',
    boardStreamCode: 'CISCE_ISC_COMMERCE',
    streamGroup: 'COMMERCE',
    qualifyingExamName: 'CISCE Indian School Certificate (Class XII)',
    subjectSets: [['ENG', 'ACC', 'BST', 'ECO', 'MAT']],
  },
  {
    weight: 3,
    boardCode: 'CISCE_ISC',
    schemeCode: 'CISCE_ISC_2020',
    boardStreamCode: 'CISCE_ISC_HUMANITIES',
    streamGroup: 'HUMANITIES',
    qualifyingExamName: 'CISCE Indian School Certificate (Class XII)',
    subjectSets: [['ENG', 'HIS', 'POL', 'SOC', 'ECO']],
  },
];

// Programme codes suitable for each stream group (used to pick realistic eligible options)
const STREAM_COURSE_PREFERENCES = {
  SCIENCE_BIO_MAT: [
    'BSC-CS', 'BSC-AIML', 'BSC-CYBS', 'BCA', 'BSC-MAT', 'BSC-PHY', 'BSC-CHE',
    'BSC-BOT', 'BSC-ZOO', 'BSC-MICR', 'BSC-BTEC', 'BSC-STAT', 'BSC-GEO', 'BSC-ELX',
    'BSC-PCHE', 'BSC-PSY', 'BSC-HSC', 'BCOM-FIN', 'BBA',
  ],
  COMMERCE: [
    'BCOM-FIN', 'BCOM-CA', 'BCOM-COOP', 'BCOM-LOG', 'BCOM-MKT',
    'BBA', 'BBA-LOG', 'BBA-TTM', 'BTTM', 'BA-ECO', 'BA-ENG',
  ],
  HUMANITIES: [
    'BA-ENG', 'BA-ECO', 'BA-DECO', 'BA-HIS', 'BA-POL', 'BA-MAL', 'BA-HIN',
    'BA-ARA', 'BA-KAN', 'BSW', 'BMC', 'BTTM', 'BBA',
  ],
  VOCATIONAL: [
    'BCOM-CA', 'BCOM-FIN', 'BBA', 'BBA-LOG', 'BCA', 'BSC-CS', 'BA-ECO', 'BA-ENG', 'BTTM',
  ],
};

// Minimal valid 1x1 JPEG bytes (used as fallback if no sample image exists on disk)
const FALLBACK_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64',
);

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const rng = createRng(20260515);
    const uploadsDir = path.resolve(__dirname, '../../../uploads/private');
    fs.mkdirSync(uploadsDir, { recursive: true });

    // Reuse existing uploaded photo/signature bytes if available so previews look real
    const existingFiles = fs.existsSync(uploadsDir)
      ? fs.readdirSync(uploadsDir).filter((f) => f.endsWith('.jpg'))
      : [];
    const samplePhotoBytes =
      existingFiles.length > 0
        ? fs.readFileSync(path.join(uploadsDir, existingFiles[0]))
        : FALLBACK_JPEG;
    const sampleSigBytes =
      existingFiles.length > 1
        ? fs.readFileSync(path.join(uploadsDir, existingFiles[1]))
        : samplePhotoBytes;

    const photoChecksum = crypto.createHash('sha256').update(samplePhotoBytes).digest('hex');
    const sigChecksum = crypto.createHash('sha256').update(sampleSigBytes).digest('hex');

    // Hash default password once for all 100 sample students (Student@123)
    const passwordHash = await bcrypt.hash('Student@123', 10);

    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Resolve target application window config (auto-create default UG FYUGP window on fresh DB)
      let [windows] = await queryInterface.sequelize.query(
        'SELECT * FROM application_window_configs WHERE public_id = :pubId LIMIT 1',
        { replacements: { pubId: TARGET_WINDOW_PUBLIC_ID }, transaction },
      );
      if (windows.length === 0) {
        const [existingAny] = await queryInterface.sequelize.query(
          "SELECT * FROM application_window_configs WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1",
          { transaction },
        );
        if (existingAny.length > 0) {
          windows = existingAny;
        } else {
          const [ayRows] = await queryInterface.sequelize.query(
            "SELECT id FROM academic_years ORDER BY is_current DESC, CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END, id DESC LIMIT 1",
            { transaction },
          );
          if (ayRows.length === 0) {
            throw new Error('No academic year found. Run core seeders first.');
          }
          const nowTs = new Date();
          await queryInterface.bulkInsert(
            'application_window_configs',
            [
              {
                public_id: TARGET_WINDOW_PUBLIC_ID,
                academic_year_id: ayRows[0].id,
                application_route_code: 'CAP_FYUGP',
                route_name: 'Centralised Allotment Process (FYUGP)',
                opens_at: new Date('2026-05-01T00:00:00Z'),
                closes_at: new Date('2026-08-31T23:59:59Z'),
                status: 'OPEN',
                allow_new_applications: true,
                allow_draft_edits_after_close: false,
                allow_submissions_after_close: false,
                payment_required: true,
                declaration_version: 'v1.0',
                declaration_text: 'I hereby declare that all particulars furnished in this application are true and correct.',
                configuration_version: 1,
                published_at: nowTs,
                created_at: nowTs,
                updated_at: nowTs,
              },
            ],
            { transaction },
          );
          [windows] = await queryInterface.sequelize.query(
            'SELECT * FROM application_window_configs WHERE public_id = :pubId LIMIT 1',
            { replacements: { pubId: TARGET_WINDOW_PUBLIC_ID }, transaction },
          );
        }
      }
      const win = windows[0];

      // Resolve UG admission_type & admission_cycle for multi-admission scope
      const [ugTypeRows] = await queryInterface.sequelize.query(
        "SELECT id FROM admission_types WHERE code = 'UG' LIMIT 1",
        { transaction },
      );
      const ugAdmissionTypeId = ugTypeRows.length > 0 ? ugTypeRows[0].id : null;
      const [ugCycleRows] = await queryInterface.sequelize.query(
        'SELECT id FROM admission_cycles WHERE admission_type_id = :tid AND academic_year_id = :ayId LIMIT 1',
        { replacements: { tid: ugAdmissionTypeId || 0, ayId: win.academic_year_id }, transaction },
      );
      const ugAdmissionCycleId = ugCycleRows.length > 0 ? ugCycleRows[0].id : null;

      // 2. Resolve STUDENT role
      const [studentRoles] = await queryInterface.sequelize.query(
        "SELECT id FROM roles WHERE code = 'STUDENT' LIMIT 1",
        { transaction },
      );
      if (studentRoles.length === 0) {
        throw new Error("Role 'STUDENT' not found.");
      }
      const studentRoleId = studentRoles[0].id;

      // 3. Load boards, schemes, board_streams, board_stream_subjects
      const [boards] = await queryInterface.sequelize.query(
        'SELECT id, board_code, board_name FROM education_boards',
        { transaction },
      );
      const [schemes] = await queryInterface.sequelize.query(
        'SELECT id, education_board_id, scheme_code, scheme_name, version_number FROM examination_schemes',
        { transaction },
      );
      const [boardStreams] = await queryInterface.sequelize.query(
        'SELECT id, examination_scheme_id, academic_stream_id, board_stream_code, board_stream_name FROM board_streams',
        { transaction },
      );
      const [bssRows] = await queryInterface.sequelize.query(
        `SELECT bss.id, bss.board_stream_id, bss.academic_subject_id,
                bss.board_subject_code, bss.board_subject_name,
                bss.marks_structure_type, bss.theory_max_marks, bss.practical_max_marks,
                bss.internal_max_marks, bss.total_max_marks, bss.is_optional,
                subj.subject_code, subj.subject_name, subj.is_language, subj.language_type
         FROM board_stream_subjects bss
         JOIN academic_subjects subj ON subj.id = bss.academic_subject_id
         WHERE bss.status = 'ACTIVE'`,
        { transaction },
      );

      const boardByCode = new Map(boards.map((b) => [b.board_code, b]));
      const schemeByCode = new Map(schemes.map((s) => [s.scheme_code, s]));
      const bsByCode = new Map(boardStreams.map((bs) => [bs.board_stream_code, bs]));
      const bssByBsAndSubj = new Map();
      for (const r of bssRows) {
        bssByBsAndSubj.set(`${r.board_stream_id}:${r.subject_code}`, r);
      }

      // 4. Load active college_courses for option preferences
      const [activeCollegeCourses] = await queryInterface.sequelize.query(
        `SELECT cc.id AS college_course_id, c.programme_code
         FROM college_courses cc
         JOIN colleges col ON col.id = cc.college_id
         JOIN courses c ON c.id = cc.course_id
         WHERE cc.is_active = 1 AND col.status = 'ACTIVE' AND c.status = 'ACTIVE'`,
        { transaction },
      );
      const ccByProgrammeCode = new Map();
      for (const row of activeCollegeCourses) {
        if (!ccByProgrammeCode.has(row.programme_code)) {
          ccByProgrammeCode.set(row.programme_code, []);
        }
        ccByProgrammeCode.get(row.programme_code).push(row.college_course_id);
      }

      // 5. Build deterministic category schedule (100 entries) and board-stream schedule (100 entries)
      const categorySchedule = [];
      for (const prof of CATEGORY_PROFILES) {
        for (let k = 0; k < prof.count; k++) {
          categorySchedule.push(prof);
        }
      }
      // Shuffle categorySchedule deterministically
      for (let i = categorySchedule.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [categorySchedule[i], categorySchedule[j]] = [categorySchedule[j], categorySchedule[i]];
      }

      const boardSchedule = [];
      for (const tpl of BOARD_STREAM_TEMPLATES) {
        for (let k = 0; k < tpl.weight; k++) {
          boardSchedule.push(tpl);
        }
      }
      for (let i = boardSchedule.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [boardSchedule[i], boardSchedule[j]] = [boardSchedule[j], boardSchedule[i]];
      }

      // 6. Seed 200 complete & paid student registrations
      for (let idx = 0; idx < TOTAL_STUDENTS; idx++) {
        const seq = idx + 1;
        const seqPad = String(seq).padStart(3, '0');
        const appNum = `KU-2026-S${String(seq).padStart(5, '0')}`;
        const email = `sample.student${seqPad}@kuadmission.test`;
        const mobile = `984700${String(1000 + seq)}`;

        // Idempotency check by application_number
        const [existingApp] = await queryInterface.sequelize.query(
          'SELECT id FROM applications WHERE application_number = :appNum LIMIT 1',
          { replacements: { appNum }, transaction },
        );
        if (existingApp.length > 0) continue;

        // Gender & Name
        let gender = 'FEMALE';
        const gRoll = rng();
        if (gRoll < 0.48) gender = 'FEMALE';
        else if (gRoll < 0.96) gender = 'MALE';
        else if (gRoll < 0.98) gender = 'TRANSGENDER';
        else gender = 'PREFER_NOT_TO_SAY';

        const firstName =
          gender === 'MALE'
            ? MALE_FIRST_NAMES[Math.floor(rng() * MALE_FIRST_NAMES.length)]
            : FEMALE_FIRST_NAMES[Math.floor(rng() * FEMALE_FIRST_NAMES.length)];
        const lastName = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
        const fullName = `${firstName} ${lastName}`;

        const guardianFirst =
          rng() < 0.5
            ? MALE_FIRST_NAMES[Math.floor(rng() * MALE_FIRST_NAMES.length)]
            : FEMALE_FIRST_NAMES[Math.floor(rng() * FEMALE_FIRST_NAMES.length)];
        const guardianName = `${guardianFirst} ${lastName}`;
        const guardianMobile = `944710${String(1000 + seq)}`;
        const alternateMobile = `956720${String(1000 + seq)}`;

        // DOB between 2007-01-01 and 2009-05-28
        const dobYear = 2007 + Math.floor(rng() * 3);
        const dobMonth = 1 + Math.floor(rng() * (dobYear === 2009 ? 5 : 12));
        const dobDay = 1 + Math.floor(rng() * 28);
        const dob = `${dobYear}-${String(dobMonth).padStart(2, '0')}-${String(dobDay).padStart(2, '0')}`;

        // Location
        const loc = KERALA_LOCATIONS[Math.floor(rng() * KERALA_LOCATIONS.length)];
        const houseNo = 10 + Math.floor(rng() * 890);

        // Submission & payment timestamps spread across last 15 days
        const daysAgo = Math.floor(rng() * 15);
        const submittedAt = new Date(now.getTime() - daysAgo * 86400000 - Math.floor(rng() * 40000000));
        const paidAt = new Date(submittedAt.getTime() + 180000);

        // 6a. User
        let userId;
        const [existingUser] = await queryInterface.sequelize.query(
          'SELECT id FROM users WHERE email = :email LIMIT 1',
          { replacements: { email }, transaction },
        );
        if (existingUser.length > 0) {
          userId = existingUser[0].id;
        } else {
          await queryInterface.bulkInsert(
            'users',
            [
              {
                public_id: crypto.randomUUID(),
                full_name: fullName,
                email,
                mobile,
                password_hash: passwordHash,
                status: 'ACTIVE',
                email_verified_at: submittedAt,
                mobile_verified_at: submittedAt,
                created_at: submittedAt,
                updated_at: paidAt,
              },
            ],
            { transaction },
          );
          const [uRows] = await queryInterface.sequelize.query(
            'SELECT id FROM users WHERE email = :email LIMIT 1',
            { replacements: { email }, transaction },
          );
          userId = uRows[0].id;
        }

        // 6b. User Role (STUDENT)
        const [existingUr] = await queryInterface.sequelize.query(
          'SELECT id FROM user_roles WHERE user_id = :userId AND role_id = :roleId LIMIT 1',
          { replacements: { userId, roleId: studentRoleId }, transaction },
        );
        if (existingUr.length === 0) {
          await queryInterface.bulkInsert(
            'user_roles',
            [{ user_id: userId, role_id: studentRoleId, assigned_at: submittedAt }],
            { transaction },
          );
        }

        // 6c. Student Profile
        let studentProfileId;
        const [existingSp] = await queryInterface.sequelize.query(
          'SELECT id FROM student_profiles WHERE user_id = :userId LIMIT 1',
          { replacements: { userId }, transaction },
        );
        if (existingSp.length > 0) {
          studentProfileId = existingSp[0].id;
        } else {
          await queryInterface.bulkInsert(
            'student_profiles',
            [
              {
                public_id: crypto.randomUUID(),
                user_id: userId,
                full_name: fullName,
                date_of_birth: dob,
                gender,
                nationality: 'Indian',
                place_of_birth: loc.district,
                alternate_mobile: alternateMobile,
                guardian_name: guardianName,
                guardian_mobile: guardianMobile,
                created_at: submittedAt,
                updated_at: paidAt,
              },
            ],
            { transaction },
          );
          const [spRows] = await queryInterface.sequelize.query(
            'SELECT id FROM student_profiles WHERE user_id = :userId LIMIT 1',
            { replacements: { userId }, transaction },
          );
          studentProfileId = spRows[0].id;
        }

        // 6d. Student Addresses (COMMUNICATION & PERMANENT)
        for (const addrType of ['COMMUNICATION', 'PERMANENT']) {
          const [existingAddr] = await queryInterface.sequelize.query(
            'SELECT id FROM student_addresses WHERE student_profile_id = :spId AND address_type = :addrType LIMIT 1',
            { replacements: { spId: studentProfileId, addrType }, transaction },
          );
          if (existingAddr.length === 0) {
            await queryInterface.bulkInsert(
              'student_addresses',
              [
                {
                  student_profile_id: studentProfileId,
                  address_type: addrType,
                  address_line_1: `House No. ${houseNo}, ${loc.locality} Road`,
                  address_line_2: `Near ${loc.postOffice} Junction`,
                  locality: loc.locality,
                  post_office: loc.postOffice,
                  pin_code: loc.pin,
                  district: loc.district,
                  state: 'Kerala',
                  country_code: 'IN',
                  created_at: submittedAt,
                  updated_at: paidAt,
                },
              ],
              { transaction },
            );
          }
        }

        // 6e. Application
        await queryInterface.bulkInsert(
          'applications',
          [
            {
              public_id: crypto.randomUUID(),
              application_number: appNum,
              student_profile_id: studentProfileId,
              academic_year_id: win.academic_year_id,
              application_route_code: win.application_route_code,
              application_variant_code: 'PRIMARY',
              status: 'COMPLETED',
              payment_status: 'PAID',
              current_step: 'payment',
              completion_percentage: 100,
              version: 10,
              submitted_at: submittedAt,
              locked_at: submittedAt,
              declaration_accepted_at: submittedAt,
              declaration_version: win.declaration_version || 'v1.0',
              submitted_snapshot_version: 9,
              admission_type_id: ugAdmissionTypeId,
              admission_cycle_id: ugAdmissionCycleId,
              created_by: userId,
              updated_by: userId,
              created_at: submittedAt,
              updated_at: paidAt,
            },
          ],
          { transaction },
        );
        const [appRows] = await queryInterface.sequelize.query(
          'SELECT id FROM applications WHERE application_number = :appNum LIMIT 1',
          { replacements: { appNum }, transaction },
        );
        const applicationId = appRows[0].id;

        // 6f. Academic Record + Subject Marks
        const tpl = boardSchedule[idx % boardSchedule.length];
        const board = boardByCode.get(tpl.boardCode);
        const scheme = schemeByCode.get(tpl.schemeCode);
        const bs = bsByCode.get(tpl.boardStreamCode);

        const chosenSubjectCodes =
          tpl.subjectSets[Math.floor(rng() * tpl.subjectSets.length)];

        // Base ability tier for this student (between 58% and 97%)
        const basePct = 0.58 + rng() * 0.39;
        const marksToInsert = [];
        let totalObtained = 0;
        let totalMaximum = 0;

        for (const subjCode of chosenSubjectCodes) {
          const bss = bssByBsAndSubj.get(`${bs.id}:${subjCode}`);
          if (!bss) continue;

          const maxMarks = Number(bss.total_max_marks || 100);
          const jitter = (rng() - 0.5) * 0.14;
          const pct = Math.min(0.99, Math.max(0.45, basePct + jitter));
          const obtained = Math.round(maxMarks * pct);

          totalObtained += obtained;
          totalMaximum += maxMarks;

          marksToInsert.push({
            academic_subject_id: bss.academic_subject_id,
            board_stream_subject_id: bss.id,
            subject_code_snapshot: bss.board_subject_code || bss.subject_code,
            subject_name_snapshot: bss.board_subject_name || bss.subject_name,
            is_language_snapshot: Boolean(bss.is_language),
            language_type_snapshot: bss.language_type || null,
            marks_structure_snapshot: bss.marks_structure_type || 'TOTAL_ONLY',
            theory_max_snapshot: bss.theory_max_marks || null,
            practical_max_snapshot: bss.practical_max_marks || null,
            internal_max_snapshot: bss.internal_max_marks || null,
            maximum_marks_snapshot: maxMarks,
            theory_obtained: null,
            practical_obtained: null,
            internal_obtained: null,
            obtained_marks: obtained.toFixed(2),
            grade_value: null,
            is_optional: Boolean(bss.is_optional),
            created_at: submittedAt,
            updated_at: submittedAt,
          });
        }

        const attemptCount = rng() < 0.88 ? 1 : 2;
        const passingYear = rng() < 0.85 ? 2026 : 2025;
        const schoolName = SCHOOLS[Math.floor(rng() * SCHOOLS.length)];
        const regNo = `${tpl.boardCode.slice(0, 4)}${passingYear}${String(100000 + seq * 137).slice(-6)}`;

        await queryInterface.bulkInsert(
          'application_academic_records',
          [
            {
              application_id: applicationId,
              education_board_id: board.id,
              examination_scheme_id: scheme.id,
              board_stream_id: bs.id,
              academic_stream_id: bs.academic_stream_id,
              qualifying_exam_name: tpl.qualifyingExamName,
              register_number: regNo,
              passing_year: passingYear,
              result_status: 'PASSED',
              institution_name: schoolName,
              institution_district: loc.district,
              attempt_count: attemptCount,
              is_betterment_exam: false,
              total_obtained_marks: totalObtained.toFixed(2),
              total_maximum_marks: totalMaximum.toFixed(2),
              grade_or_result: 'PASSED',
              configuration_snapshot: JSON.stringify({
                boardCode: board.board_code,
                boardName: board.board_name,
                schemeCode: scheme.scheme_code,
                schemeName: scheme.scheme_name,
                streamName: bs.board_stream_name,
                schemeVersion: scheme.version_number || 1,
              }),
              created_at: submittedAt,
              updated_at: submittedAt,
            },
          ],
          { transaction },
        );

        const [arRows] = await queryInterface.sequelize.query(
          'SELECT id FROM application_academic_records WHERE application_id = :applicationId LIMIT 1',
          { replacements: { applicationId }, transaction },
        );
        const academicRecordId = arRows[0].id;

        if (marksToInsert.length > 0) {
          await queryInterface.bulkInsert(
            'application_subject_marks',
            marksToInsert.map((m) => ({
              application_academic_record_id: academicRecordId,
              ...m,
            })),
            { transaction },
          );
        }

        // 6g. Claims (Reservation + Optional Weightage & Special Category)
        const catProfile = categorySchedule[idx % categorySchedule.length];
        const claimsToInsert = [
          {
            public_id: crypto.randomUUID(),
            application_id: applicationId,
            claim_type: 'RESERVATION',
            claim_code: catProfile.primary,
            certificate_number: catProfile.certAuthority
              ? `KL/${loc.district.slice(0, 3).toUpperCase()}/2026/${catProfile.primary}-${seqPad}`
              : null,
            issuing_authority: catProfile.certAuthority,
            issue_date: catProfile.certAuthority ? '2026-02-15' : null,
            valid_until: catProfile.certAuthority ? '2027-03-31' : null,
            claim_data: null,
            status: 'DECLARED',
            declared_at: submittedAt,
            created_at: submittedAt,
            updated_at: submittedAt,
          },
        ];

        if (catProfile.sub) {
          claimsToInsert.push({
            public_id: crypto.randomUUID(),
            application_id: applicationId,
            claim_type: 'RESERVATION',
            claim_code: catProfile.sub,
            certificate_number: `KL/${loc.district.slice(0, 3).toUpperCase()}/2026/${catProfile.sub}-${seqPad}`,
            issuing_authority: catProfile.certAuthority,
            issue_date: '2026-02-15',
            valid_until: '2027-03-31',
            claim_data: null,
            status: 'DECLARED',
            declared_at: submittedAt,
            created_at: submittedAt,
            updated_at: submittedAt,
          });
        }

        // ~35% of students have a weightage claim (NSS / NCC / SPC / SCOUTS_GUIDES)
        if (rng() < 0.35) {
          const w = WEIGHTAGE_OPTIONS[Math.floor(rng() * WEIGHTAGE_OPTIONS.length)];
          claimsToInsert.push({
            public_id: crypto.randomUUID(),
            application_id: applicationId,
            claim_type: 'WEIGHTAGE',
            claim_code: w.code,
            certificate_number: `${w.code}/KU/2026/${seqPad}`,
            issuing_authority: w.authority,
            issue_date: '2026-03-10',
            valid_until: null,
            claim_data: null,
            status: 'DECLARED',
            declared_at: submittedAt,
            created_at: submittedAt,
            updated_at: submittedAt,
          });
        }

        // ~12% of students have a special category claim (PWD / SPORTS / ARTS_CULTURAL)
        if (rng() < 0.12) {
          const sp = SPECIAL_CAT_OPTIONS[Math.floor(rng() * SPECIAL_CAT_OPTIONS.length)];
          claimsToInsert.push({
            public_id: crypto.randomUUID(),
            application_id: applicationId,
            claim_type: 'SPECIAL_CATEGORY',
            claim_code: sp.code,
            certificate_number: `${sp.code}/KL/2026/${seqPad}`,
            issuing_authority: sp.authority,
            issue_date: '2026-01-20',
            valid_until: null,
            claim_data: null,
            status: 'DECLARED',
            declared_at: submittedAt,
            created_at: submittedAt,
            updated_at: submittedAt,
          });
        }

        await queryInterface.bulkInsert('application_claims', claimsToInsert, {
          transaction,
        });

        // 6h. Documents (PHOTO & SIGNATURE — write real JPEG copies to uploads/private/)
        const photoStorageKey = `sample-student-${seqPad}-photo.jpg`;
        const sigStorageKey = `sample-student-${seqPad}-signature.jpg`;
        const photoFilePath = path.join(uploadsDir, photoStorageKey);
        const sigFilePath = path.join(uploadsDir, sigStorageKey);
        if (!fs.existsSync(photoFilePath)) {
          fs.writeFileSync(photoFilePath, samplePhotoBytes);
        }
        if (!fs.existsSync(sigFilePath)) {
          fs.writeFileSync(sigFilePath, sampleSigBytes);
        }

        await queryInterface.bulkInsert(
          'application_documents',
          [
            {
              public_id: crypto.randomUUID(),
              application_id: applicationId,
              document_code: 'PHOTO',
              original_file_name: `student-${seqPad}-photo.jpg`,
              storage_key: photoStorageKey,
              mime_type: 'image/jpeg',
              file_extension: 'jpg',
              file_size_bytes: samplePhotoBytes.length,
              checksum: photoChecksum,
              uploaded_by: userId,
              uploaded_at: submittedAt,
              document_status: 'UPLOADED',
              version_number: 1,
              replaces_document_id: null,
              metadata: null,
              created_at: submittedAt,
              updated_at: submittedAt,
            },
            {
              public_id: crypto.randomUUID(),
              application_id: applicationId,
              document_code: 'SIGNATURE',
              original_file_name: `student-${seqPad}-signature.jpg`,
              storage_key: sigStorageKey,
              mime_type: 'image/jpeg',
              file_extension: 'jpg',
              file_size_bytes: sampleSigBytes.length,
              checksum: sigChecksum,
              uploaded_by: userId,
              uploaded_at: submittedAt,
              document_status: 'UPLOADED',
              version_number: 1,
              replaces_document_id: null,
              metadata: null,
              created_at: submittedAt,
              updated_at: submittedAt,
            },
          ],
          { transaction },
        );

        // 6i. Option Preferences (3–6 stream-appropriate active college_courses)
        const prefProgrammes = STREAM_COURSE_PREFERENCES[tpl.streamGroup] || [];
        const candidateCcIds = [];
        for (const pCode of prefProgrammes) {
          const ids = ccByProgrammeCode.get(pCode);
          if (ids) candidateCcIds.push(...ids);
        }
        // Fallback to any active college courses if needed
        const pool =
          candidateCcIds.length > 0
            ? [...new Set(candidateCcIds)]
            : activeCollegeCourses.map((r) => r.college_course_id);

        // Shuffle pool deterministically for this student
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }

        const optionCount = Math.min(pool.length, 3 + Math.floor(rng() * 4)); // 3 to 6 options
        if (optionCount > 0) {
          const optionRows = pool.slice(0, optionCount).map((ccId, optIdx) => ({
            public_id: crypto.randomUUID(),
            application_id: applicationId,
            college_course_id: ccId,
            priority_order: optIdx + 1,
            created_at: submittedAt,
            updated_at: submittedAt,
          }));
          await queryInterface.bulkInsert(
            'application_option_preferences',
            optionRows,
            { transaction },
          );
        }

        // 6j. Declaration
        await queryInterface.bulkInsert(
          'application_declarations',
          [
            {
              application_id: applicationId,
              declaration_code: 'STUDENT_SUBMISSION_DECLARATION',
              declaration_version: win.declaration_version || 'v1.0',
              declaration_text_snapshot: win.declaration_text,
              accepted_by_user_id: userId,
              accepted_at: submittedAt,
              ip_address: '127.0.0.1',
              created_at: submittedAt,
            },
          ],
          { transaction },
        );

        // 6k. Payment (SC/ST -> ₹150, others -> ₹400)
        const isScSt = catProfile.primary === 'SC' || catProfile.primary === 'ST';
        const feeCategory = isScSt ? 'SC_ST' : 'GENERAL';
        const amountInr = isScSt ? '150.00' : '400.00';
        const payMethod = PAYMENT_METHODS[Math.floor(rng() * PAYMENT_METHODS.length)];
        const merchantOrderNo = `KUSBI2026S${String(seq).padStart(6, '0')}`;
        const bankRefNo = `SBIEPAY2026S${String(100000 + seq * 97)}`;
        const receiptNumber = `KU-RCPT-2026-S${String(seq).padStart(5, '0')}`;
        const channelDetail =
          payMethod === 'UPI'
            ? `student${seqPad}@sbi`
            : payMethod === 'NET_BANKING'
              ? 'State Bank of India'
              : `XXXX-XXXX-XXXX-${String(1000 + seq)}`;

        await queryInterface.bulkInsert(
          'application_payments',
          [
            {
              public_id: crypto.randomUUID(),
              application_id: applicationId,
              student_user_id: userId,
              gateway_provider: 'SBI_EPAY',
              gateway_mode: 'DUMMY',
              merchant_order_no: merchantOrderNo,
              bank_reference_no: bankRefNo,
              payment_method: payMethod,
              payment_channel_detail: channelDetail,
              fee_category: feeCategory,
              amount_inr: amountInr,
              currency: 'INR',
              status: 'SUCCESS',
              gateway_status_code: '00',
              gateway_status_message: 'Transaction Successful (SBI ePay Dummy Mode)',
              receipt_number: receiptNumber,
              paid_at: paidAt,
              gateway_payload: JSON.stringify({
                atrn: bankRefNo,
                mode: 'DUMMY',
                amount: amountInr,
                status: 'SUCCESS',
                gateway: 'SBI_EPAY',
                payMode: payMethod,
                bankCode: 'SBI',
                currency: 'INR',
                merchantId: 'KU_FYUGP_CAP_MERCHANT',
                statusCode: '00',
                statusDesc: 'Transaction Successful (SBI ePay Dummy Mode)',
                channelDetail,
                merchantOrderNo,
                transactionDate: paidAt.toISOString(),
              }),
              created_at: paidAt,
              updated_at: paidAt,
            },
          ],
          { transaction },
        );

        // 6l. Status History
        await queryInterface.bulkInsert(
          'application_status_history',
          [
            {
              application_id: applicationId,
              from_status: null,
              to_status: 'DRAFT',
              reason_code: 'APPLICATION_CREATED',
              safe_note: 'Sample application initialized via CAP FYUGP registration window.',
              changed_by_user_id: userId,
              changed_at: new Date(submittedAt.getTime() - 600000),
              correlation_id: null,
            },
            {
              application_id: applicationId,
              from_status: 'DRAFT',
              to_status: 'SUBMITTED',
              reason_code: 'STUDENT_SUBMITTED',
              safe_note: 'Student accepted declaration and submitted application.',
              changed_by_user_id: userId,
              changed_at: submittedAt,
              correlation_id: null,
            },
            {
              application_id: applicationId,
              from_status: 'SUBMITTED',
              to_status: 'COMPLETED',
              reason_code: 'PAYMENT_CONFIRMED',
              safe_note: `Application fee of INR ${amountInr} paid via ${payMethod} (Receipt: ${receiptNumber}).`,
              changed_by_user_id: userId,
              changed_at: paidAt,
              correlation_id: null,
            },
          ],
          { transaction },
        );

        // 6m. Student Notification
        await queryInterface.bulkInsert(
          'student_notifications',
          [
            {
              public_id: crypto.randomUUID(),
              user_id: userId,
              application_id: applicationId,
              event_code: 'APPLICATION_COMPLETED',
              title: 'Application Completed & Payment Confirmed',
              message: `Your FYUGP CAP application ${appNum} is complete. Receipt ${receiptNumber} (INR ${amountInr}) has been recorded.`,
              is_read: false,
              created_at: paidAt,
            },
          ],
          { transaction },
        );
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const [apps] = await queryInterface.sequelize.query(
        "SELECT id, student_profile_id FROM applications WHERE application_number LIKE 'KU-2026-S%'",
        { transaction },
      );
      const appIds = apps.map((a) => a.id);

      if (appIds.length > 0) {
        await queryInterface.bulkDelete(
          'student_notifications',
          { application_id: appIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'application_status_history',
          { application_id: appIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'application_payments',
          { application_id: appIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'application_declarations',
          { application_id: appIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'application_option_preferences',
          { application_id: appIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'application_documents',
          { application_id: appIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'application_claims',
          { application_id: appIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'application_academic_records',
          { application_id: appIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'applications',
          { id: appIds },
          { transaction },
        );
      }

      const [users] = await queryInterface.sequelize.query(
        "SELECT id FROM users WHERE email LIKE 'sample.student%@kuadmission.test'",
        { transaction },
      );
      const userIds = users.map((u) => u.id);
      if (userIds.length > 0) {
        await queryInterface.bulkDelete('users', { id: userIds }, { transaction });
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};
