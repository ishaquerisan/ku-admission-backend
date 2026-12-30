'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');

/**
 * SAMPLE DATA ONLY — Safe to DELETE before Production deployment!
 *
 * Consolidated Sample Colleges, Courses, Offerings, Intakes & Login Credentials:
 *   1. 5 distinct Kannur University affiliated colleges (Govt, Aided Non-Minority,
 *      Aided Minority, Govt Educational Inst / IHRD, Unaided / Self-Financing)
 *   2. 15 active course offerings totalling exactly 150 sanctioned seats (30 per college)
 *   3. Sample COLLEGE_ADMIN (5) & COLLEGE_STAFF (3) accounts linked to each college
 *      - College Admin password : CollegeAdmin@123
 *      - College Staff password : CollegeStaff@123
 *   4. Sample SECTION_STAFF account (section.ug@ku-sample.ac.in / SectionStaff@123)
 */

const SAMPLE_COLLEGE_ACCOUNTS = [
  {
    college_code: 'KU-GCK',
    admin: { full_name: 'Dr. Ramesh Babu K. (Brennen Admin)', email: 'admin.gck@ku-sample.ac.in', mobile: '9847101001' },
    staff: { full_name: 'Meera Krishnan (Brennen Staff)', email: 'staff.gck@ku-sample.ac.in', mobile: '9847201001' },
  },
  {
    college_code: 'KU-SNC',
    admin: { full_name: 'SN College Kannur Admin', email: 'admin.snc@ku-sample.ac.in', mobile: '9847101004' },
    staff: { full_name: 'Anjali Menon (SN College Staff)', email: 'staff.snc@ku-sample.ac.in', mobile: '9847201004' },
  },
  {
    college_code: 'KU-NMC',
    admin: { full_name: 'Nirmalagiri College Admin', email: 'admin.nmc@ku-sample.ac.in', mobile: '9847101005' },
    staff: { full_name: 'Suresh Nair (Nirmalagiri Staff)', email: 'staff.nmc@ku-sample.ac.in', mobile: '9847201005' },
  },
  {
    college_code: 'KU-CASP',
    admin: { full_name: 'CAS Pattuvam (IHRD) Admin', email: 'admin.casp@ku-sample.ac.in', mobile: '9847101008' },
  },
  {
    college_code: 'KU-DPAS',
    admin: { full_name: 'De Paul Edathotty Admin', email: 'admin.dpas@ku-sample.ac.in', mobile: '9847101009' },
  },
];

// 5 colleges x 3 courses x 10 seats = 150 total sanctioned seats
const SAMPLE_COLLEGES = [
  {
    college_code: 'KU-GCK',
    name: 'Government Brennen College, Thalassery',
    short_name: 'Brennen College',
    establishment_year: 1890,
    college_type_code: 'GOVERNMENT',
    management_type_code: 'STATE_GOVT',
    minority_status: false,
    minority_type_code: null,
    managing_community: null,
    institution_category: 'Arts and Science',
    address_line_1: 'Dharmadam P.O.',
    address_line_2: 'Thalassery',
    locality: 'Dharmadam',
    post_office: 'Dharmadam',
    pin_code: '670106',
    district: 'Kannur',
    taluk: 'Thalassery',
    state: 'Kerala',
    country: 'India',
    official_email: 'principal@brennencollege.ac.in',
    official_phone: '+91-490-2346027',
    website: 'https://www.brennencollege.ac.in',
    principal_name: 'Dr. Ramesh Babu K.',
    principal_contact: '+91-9447101001',
    participates_in_cap: true,
    has_management_route: false,
    has_community_route: false,
    status: 'ACTIVE',
    internal_remarks: 'Sample Government Arts & Science flagship college (Kannur).',
    affiliation_ref: 'KU/AFF/2025-26/GCK-001',
    courses: [
      { programme_code: 'BSC-MAT', intake: 10 },
      { programme_code: 'BA-ENG', intake: 10 },
      { programme_code: 'BCOM-FIN', intake: 10 },
    ],
  },
  {
    college_code: 'KU-SNC',
    name: 'Sree Narayana College, Kannur',
    short_name: 'SN College Kannur',
    establishment_year: 1960,
    college_type_code: 'AIDED',
    management_type_code: 'CORPORATE_EDU',
    minority_status: false,
    minority_type_code: null,
    managing_community: 'Sree Narayana Trusts',
    institution_category: 'Arts and Science',
    address_line_1: 'Thottada P.O.',
    address_line_2: 'Kannur',
    locality: 'Thottada',
    post_office: 'Thottada',
    pin_code: '670007',
    district: 'Kannur',
    taluk: 'Kannur',
    state: 'Kerala',
    country: 'India',
    official_email: 'principal@sncollegekannur.ac.in',
    official_phone: '+91-497-2731085',
    website: 'https://www.sncollegekannur.ac.in',
    principal_name: 'Dr. Pradeepan T.',
    principal_contact: '+91-9447101004',
    participates_in_cap: true,
    has_management_route: true,
    has_community_route: true,
    status: 'ACTIVE',
    internal_remarks: 'Sample Aided Corporate Non-Minority college with CAP, Management & Community routes.',
    affiliation_ref: 'KU/AFF/2025-26/SNC-004',
    courses: [
      { programme_code: 'BSC-PHY', intake: 10 },
      { programme_code: 'BA-ECO', intake: 10 },
      { programme_code: 'BCOM-FIN', intake: 10 },
    ],
  },
  {
    college_code: 'KU-NMC',
    name: 'Nirmalagiri College, Kuthuparamba',
    short_name: 'Nirmalagiri College',
    establishment_year: 1964,
    college_type_code: 'AIDED',
    management_type_code: 'CORPORATE_EDU',
    minority_status: true,
    minority_type_code: 'CHRISTIAN',
    managing_community: 'Archdiocese of Tellicherry',
    institution_category: 'Arts and Science',
    address_line_1: 'Nirmalagiri P.O.',
    address_line_2: 'Kuthuparamba',
    locality: 'Nirmalagiri',
    post_office: 'Nirmalagiri',
    pin_code: '670701',
    district: 'Kannur',
    taluk: 'Thalassery',
    state: 'Kerala',
    country: 'India',
    official_email: 'principal@nirmalagiricollege.ac.in',
    official_phone: '+91-490-2361247',
    website: 'https://www.nirmalagiricollege.ac.in',
    principal_name: 'Dr. Sebastian Joseph',
    principal_contact: '+91-9447101005',
    participates_in_cap: true,
    has_management_route: true,
    has_community_route: true,
    status: 'ACTIVE',
    internal_remarks: 'Sample Aided Christian Minority Corporate college.',
    affiliation_ref: 'KU/AFF/2025-26/NMC-005',
    courses: [
      { programme_code: 'BSC-CHE', intake: 10 },
      { programme_code: 'BA-HIS', intake: 10 },
      { programme_code: 'BCOM-FIN', intake: 10 },
    ],
  },
  {
    college_code: 'KU-CASP',
    name: 'College of Applied Science (IHRD), Pattuvam',
    short_name: 'CAS Pattuvam (IHRD)',
    establishment_year: 1999,
    college_type_code: 'GOVT_EDU_INST',
    management_type_code: 'QUASI_GOVT',
    minority_status: false,
    minority_type_code: null,
    managing_community: 'IHRD Kerala',
    institution_category: 'Applied Science & Technology',
    address_line_1: 'Kuttikkol, Pattuvam P.O.',
    address_line_2: 'Taliparamba',
    locality: 'Pattuvam',
    post_office: 'Pattuvam',
    pin_code: '670143',
    district: 'Kannur',
    taluk: 'Taliparamba',
    state: 'Kerala',
    country: 'India',
    official_email: 'caspattuvam@ihrd.ac.in',
    official_phone: '+91-460-2206050',
    website: 'https://www.caspattuvam.ihrd.ac.in',
    principal_name: 'Dr. Rajeev N.',
    principal_contact: '+91-9447101008',
    participates_in_cap: true,
    has_management_route: false,
    has_community_route: false,
    status: 'ACTIVE',
    internal_remarks: 'Sample Quasi-Government (IHRD) Applied Science institution.',
    affiliation_ref: 'KU/AFF/2025-26/CASP-008',
    courses: [
      { programme_code: 'BSC-CS', intake: 10 },
      { programme_code: 'BCA', intake: 10 },
      { programme_code: 'BCOM-CA', intake: 10 },
    ],
  },
  {
    college_code: 'KU-DPAS',
    name: 'De Paul Arts and Science College, Edathotty',
    short_name: 'De Paul College',
    establishment_year: 2013,
    college_type_code: 'UNAIDED',
    management_type_code: 'PRIVATE_TRUST',
    minority_status: true,
    minority_type_code: 'CHRISTIAN',
    managing_community: 'Vincentian Congregation Educational Trust',
    institution_category: 'Self-Financing Arts and Science',
    address_line_1: 'Edathotty, Kakkayangad P.O.',
    address_line_2: 'Iritty',
    locality: 'Edathotty',
    post_office: 'Kakkayangad',
    pin_code: '670673',
    district: 'Kannur',
    taluk: 'Iritty',
    state: 'Kerala',
    country: 'India',
    official_email: 'principal@depaul.edu.in',
    official_phone: '+91-490-2453240',
    website: 'https://www.depaul.edu.in',
    principal_name: 'Fr. Dr. Mathew Thomas',
    principal_contact: '+91-9447101009',
    participates_in_cap: true,
    has_management_route: true,
    has_community_route: false,
    status: 'ACTIVE',
    internal_remarks: 'Sample Unaided / Self-Financing Christian Minority college.',
    affiliation_ref: 'KU/AFF/2025-26/DPAS-009',
    courses: [
      { programme_code: 'BCA', intake: 10 },
      { programme_code: 'BBA', intake: 10 },
      { programme_code: 'BA-ENG', intake: 10 },
    ],
  },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Resolve lookup maps
      const [collegeTypes] = await queryInterface.sequelize.query(
        'SELECT id, code FROM college_types',
        { transaction },
      );
      const [managementTypes] = await queryInterface.sequelize.query(
        'SELECT id, code FROM management_types',
        { transaction },
      );
      const [minorityTypes] = await queryInterface.sequelize.query(
        'SELECT id, code FROM minority_types',
        { transaction },
      );
      const [courses] = await queryInterface.sequelize.query(
        'SELECT id, programme_code, default_cap_participation FROM courses',
        { transaction },
      );

      const collegeTypeMap = new Map(collegeTypes.map((r) => [r.code, r.id]));
      const managementTypeMap = new Map(managementTypes.map((r) => [r.code, r.id]));
      const minorityTypeMap = new Map(minorityTypes.map((r) => [r.code, r.id]));
      const courseMap = new Map(courses.map((r) => [r.programme_code, r]));

      // 2. Resolve active/current or latest academic year (or create 2026-27 if none exists)
      const [academicYears] = await queryInterface.sequelize.query(
        'SELECT id, code FROM academic_years ORDER BY is_current DESC, CASE WHEN status = \'ACTIVE\' THEN 0 ELSE 1 END, id DESC LIMIT 1',
        { transaction },
      );
      let academicYearId;
      if (academicYears.length > 0) {
        academicYearId = academicYears[0].id;
      } else {
        await queryInterface.bulkInsert(
          'academic_years',
          [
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
          ],
          { transaction },
        );
        const [createdAy] = await queryInterface.sequelize.query(
          "SELECT id FROM academic_years WHERE code = '2026-27' LIMIT 1",
          { transaction },
        );
        academicYearId = createdAy[0].id;
      }

      // Resolve UG admission_type, cycle, and FYUGP programme structure for multi-admission scope
      const [ugTypeRows] = await queryInterface.sequelize.query(
        "SELECT id FROM admission_types WHERE code = 'UG' LIMIT 1",
        { transaction },
      );
      const ugTypeId = ugTypeRows.length > 0 ? ugTypeRows[0].id : null;
      const [fyugpRows] = await queryInterface.sequelize.query(
        "SELECT id FROM programme_structures WHERE code = 'FYUGP' LIMIT 1",
        { transaction },
      );
      const fyugpStructId = fyugpRows.length > 0 ? fyugpRows[0].id : null;
      const [ugCycleRows] = await queryInterface.sequelize.query(
        'SELECT id FROM admission_cycles WHERE admission_type_id = :tid AND academic_year_id = :ayId LIMIT 1',
        { replacements: { tid: ugTypeId || 0, ayId: academicYearId }, transaction },
      );
      const ugCycleId = ugCycleRows.length > 0 ? ugCycleRows[0].id : null;

      // 3. Seed each college + routes + affiliation + college_courses + offerings + intakes
      for (const item of SAMPLE_COLLEGES) {
        const collegeTypeId = collegeTypeMap.get(item.college_type_code);
        if (!collegeTypeId) {
          throw new Error(`Missing college_type '${item.college_type_code}'. Run level-2 master data seeder first.`);
        }
        const managementTypeId = item.management_type_code
          ? managementTypeMap.get(item.management_type_code) || null
          : null;
        const minorityTypeId = item.minority_type_code
          ? minorityTypeMap.get(item.minority_type_code) || null
          : null;

        let collegeId;
        const [existingCollege] = await queryInterface.sequelize.query(
          'SELECT id FROM colleges WHERE college_code = :code LIMIT 1',
          { replacements: { code: item.college_code }, transaction },
        );

        if (existingCollege.length > 0) {
          collegeId = existingCollege[0].id;
        } else {
          await queryInterface.bulkInsert(
            'colleges',
            [
              {
                public_id: crypto.randomUUID(),
                college_code: item.college_code,
                name: item.name,
                short_name: item.short_name,
                establishment_year: item.establishment_year,
                college_type_id: collegeTypeId,
                management_type_id: managementTypeId,
                minority_status: item.minority_status,
                minority_type_id: minorityTypeId,
                managing_community: item.managing_community,
                institution_category: item.institution_category,
                address_line_1: item.address_line_1,
                address_line_2: item.address_line_2,
                locality: item.locality,
                post_office: item.post_office,
                pin_code: item.pin_code,
                district: item.district,
                taluk: item.taluk,
                state: item.state,
                country: item.country,
                official_email: item.official_email,
                official_phone: item.official_phone,
                website: item.website,
                principal_name: item.principal_name,
                principal_contact: item.principal_contact,
                participates_in_cap: item.participates_in_cap,
                has_management_route: item.has_management_route,
                has_community_route: item.has_community_route,
                status: item.status,
                internal_remarks: item.internal_remarks,
                created_at: now,
                updated_at: now,
              },
            ],
            { transaction },
          );
          const [insertedCollege] = await queryInterface.sequelize.query(
            'SELECT id FROM colleges WHERE college_code = :code LIMIT 1',
            { replacements: { code: item.college_code }, transaction },
          );
          collegeId = insertedCollege[0].id;
        }

        // 3a. Admission routes
        const routes = [];
        if (item.participates_in_cap) routes.push('CAP');
        if (item.has_management_route) routes.push('MANAGEMENT');
        if (item.has_community_route) routes.push('COMMUNITY');

        for (const routeCode of routes) {
          const [existingRoute] = await queryInterface.sequelize.query(
            'SELECT id FROM college_admission_routes WHERE college_id = :collegeId AND route_code = :routeCode AND academic_year_id = :academicYearId LIMIT 1',
            { replacements: { collegeId, routeCode, academicYearId }, transaction },
          );
          if (existingRoute.length === 0) {
            await queryInterface.bulkInsert(
              'college_admission_routes',
              [
                {
                  college_id: collegeId,
                  route_code: routeCode,
                  is_enabled: true,
                  academic_year_id: academicYearId,
                  approval_reference: `${item.affiliation_ref}/${routeCode}`,
                  created_at: now,
                  updated_at: now,
                },
              ],
              { transaction },
            );
          }
        }

        // 3b. College-level verified affiliation
        let affiliationId;
        const [existingAff] = await queryInterface.sequelize.query(
          'SELECT id FROM affiliations WHERE college_id = :collegeId AND reference_number = :ref LIMIT 1',
          { replacements: { collegeId, ref: item.affiliation_ref }, transaction },
        );
        if (existingAff.length > 0) {
          affiliationId = existingAff[0].id;
        } else {
          await queryInterface.bulkInsert(
            'affiliations',
            [
              {
                public_id: crypto.randomUUID(),
                college_id: collegeId,
                course_id: null,
                authority: 'Kannur University',
                reference_number: item.affiliation_ref,
                approval_date: '2025-05-15',
                valid_from: '2025-06-01',
                valid_to: '2028-05-31',
                document_reference: `/docs/affiliations/${item.college_code.toLowerCase()}.pdf`,
                verification_status: 'VERIFIED',
                verified_at: now,
                remarks: 'Sample verified university affiliation.',
                created_at: now,
                updated_at: now,
              },
            ],
            { transaction },
          );
          const [insertedAff] = await queryInterface.sequelize.query(
            'SELECT id FROM affiliations WHERE college_id = :collegeId AND reference_number = :ref LIMIT 1',
            { replacements: { collegeId, ref: item.affiliation_ref }, transaction },
          );
          affiliationId = insertedAff[0].id;
        }

        // 3c. College-course mappings, annual offerings, and approved intakes
        for (const courseSpec of item.courses) {
          const courseRow = courseMap.get(courseSpec.programme_code);
          if (!courseRow) continue;

          let collegeCourseId;
          const [existingCc] = await queryInterface.sequelize.query(
            'SELECT id FROM college_courses WHERE college_id = :collegeId AND course_id = :courseId LIMIT 1',
            { replacements: { collegeId, courseId: courseRow.id }, transaction },
          );
          if (existingCc.length > 0) {
            collegeCourseId = existingCc[0].id;
          } else {
            await queryInterface.bulkInsert(
              'college_courses',
              [
                {
                  public_id: crypto.randomUUID(),
                  college_id: collegeId,
                  course_id: courseRow.id,
                  college_programme_code: `${item.college_code}-${courseSpec.programme_code}`,
                  is_active: true,
                  remarks: 'Sample college-course mapping.',
                  created_at: now,
                  updated_at: now,
                },
              ],
              { transaction },
            );
            const [insertedCc] = await queryInterface.sequelize.query(
              'SELECT id FROM college_courses WHERE college_id = :collegeId AND course_id = :courseId LIMIT 1',
              { replacements: { collegeId, courseId: courseRow.id }, transaction },
            );
            collegeCourseId = insertedCc[0].id;
          }

          let offeringId;
          const [existingOffering] = await queryInterface.sequelize.query(
            'SELECT id FROM college_course_offerings WHERE college_course_id = :collegeCourseId AND academic_year_id = :academicYearId LIMIT 1',
            { replacements: { collegeCourseId, academicYearId }, transaction },
          );
          if (existingOffering.length > 0) {
            offeringId = existingOffering[0].id;
          } else {
            await queryInterface.bulkInsert(
              'college_course_offerings',
              [
                {
                  public_id: crypto.randomUUID(),
                  college_course_id: collegeCourseId,
                  academic_year_id: academicYearId,
                  offering_status: 'ACTIVE',
                  cap_participation: Boolean(courseRow.default_cap_participation),
                  sanctioned_seats: courseSpec.intake,
                  affiliation_required: false,
                  affiliation_id: affiliationId,
                  approval_status: 'APPROVED',
                  admission_type_id: ugTypeId,
                  admission_cycle_id: ugCycleId,
                  programme_structure_id: fyugpStructId,
                  remarks: 'Sample active approved offering.',
                  created_at: now,
                  updated_at: now,
                },
              ],
              { transaction },
            );
            const [insertedOffering] = await queryInterface.sequelize.query(
              'SELECT id FROM college_course_offerings WHERE college_course_id = :collegeCourseId AND academic_year_id = :academicYearId LIMIT 1',
              { replacements: { collegeCourseId, academicYearId }, transaction },
            );
            offeringId = insertedOffering[0].id;
          }

          const [existingIntake] = await queryInterface.sequelize.query(
            'SELECT id FROM course_intakes WHERE college_course_offering_id = :offeringId AND version_number = 1 LIMIT 1',
            { replacements: { offeringId }, transaction },
          );
          if (existingIntake.length === 0) {
            await queryInterface.bulkInsert(
              'course_intakes',
              [
                {
                  public_id: crypto.randomUUID(),
                  college_course_offering_id: offeringId,
                  sanctioned_intake: courseSpec.intake,
                  approved_additional_intake: 0,
                  effective_total_intake: courseSpec.intake,
                  approval_reference: `${item.affiliation_ref}/INT-${courseSpec.programme_code}`,
                  approval_date: '2025-05-20',
                  additional_intake_reference: null,
                  status: 'APPROVED',
                  version_number: 1,
                  verified_at: now,
                  approved_at: now,
                  remarks: 'Sample approved sanctioned intake.',
                  created_at: now,
                  updated_at: now,
                },
              ],
              { transaction },
            );
          }
        }
      }

      // 4. Seed sample COLLEGE_ADMIN, COLLEGE_STAFF, and SECTION_STAFF login accounts
      const adminPasswordHash = await bcrypt.hash('CollegeAdmin@123', 12);
      const staffPasswordHash = await bcrypt.hash('CollegeStaff@123', 12);
      const sectionPasswordHash = await bcrypt.hash('SectionStaff@123', 12);

      const [roles] = await queryInterface.sequelize.query(
        "SELECT id, code FROM roles WHERE code IN ('COLLEGE_ADMIN', 'COLLEGE_STAFF', 'SECTION_STAFF')",
        { transaction },
      );
      const adminRole = roles.find((r) => r.code === 'COLLEGE_ADMIN');
      const staffRole = roles.find((r) => r.code === 'COLLEGE_STAFF');
      const sectionRole = roles.find((r) => r.code === 'SECTION_STAFF');

      const ensureAccount = async (collegeId, account, roleId, passwordHash, isPrimary) => {
        const [existingUsers] = await queryInterface.sequelize.query(
          'SELECT id FROM users WHERE email = :email LIMIT 1',
          { replacements: { email: account.email }, transaction },
        );

        let userId;
        if (existingUsers.length > 0) {
          userId = existingUsers[0].id;
        } else {
          await queryInterface.bulkInsert(
            'users',
            [
              {
                public_id: crypto.randomUUID(),
                full_name: account.full_name,
                email: account.email,
                mobile: account.mobile,
                password_hash: passwordHash,
                status: 'ACTIVE',
                email_verified_at: now,
                created_at: now,
                updated_at: now,
              },
            ],
            { transaction },
          );
          const [inserted] = await queryInterface.sequelize.query(
            'SELECT id FROM users WHERE email = :email LIMIT 1',
            { replacements: { email: account.email }, transaction },
          );
          userId = inserted[0].id;
        }

        const [existingUr] = await queryInterface.sequelize.query(
          'SELECT id FROM user_roles WHERE user_id = :userId AND role_id = :roleId LIMIT 1',
          { replacements: { userId, roleId }, transaction },
        );
        if (existingUr.length === 0) {
          await queryInterface.bulkInsert(
            'user_roles',
            [{ user_id: userId, role_id: roleId, assigned_at: now }],
            { transaction },
          );
        }

        if (collegeId) {
          const [existingAssign] = await queryInterface.sequelize.query(
            'SELECT id FROM user_college_assignments WHERE user_id = :userId AND college_id = :collegeId AND revoked_at IS NULL LIMIT 1',
            { replacements: { userId, collegeId }, transaction },
          );
          if (existingAssign.length === 0) {
            await queryInterface.bulkInsert(
              'user_college_assignments',
              [{ user_id: userId, college_id: collegeId, is_primary: isPrimary, assigned_at: now }],
              { transaction },
            );
          }
        }
      };

      if (adminRole && staffRole) {
        for (const entry of SAMPLE_COLLEGE_ACCOUNTS) {
          const [colRows] = await queryInterface.sequelize.query(
            'SELECT id FROM colleges WHERE college_code = :code LIMIT 1',
            { replacements: { code: entry.college_code }, transaction },
          );
          if (colRows.length === 0) continue;
          const collegeId = colRows[0].id;
          await ensureAccount(collegeId, entry.admin, adminRole.id, adminPasswordHash, true);
          if (entry.staff) {
            await ensureAccount(collegeId, entry.staff, staffRole.id, staffPasswordHash, false);
          }
        }
      }

      if (sectionRole) {
        await ensureAccount(
          null,
          {
            full_name: 'UG Admission Section Officer',
            email: 'section.ug@ku-sample.ac.in',
            mobile: '9847301001',
          },
          sectionRole.id,
          sectionPasswordHash,
          false,
        );
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface) {
    const codes = SAMPLE_COLLEGES.map((c) => c.college_code);
    const transaction = await queryInterface.sequelize.transaction();

    try {
      const [colleges] = await queryInterface.sequelize.query(
        'SELECT id FROM colleges WHERE college_code IN (:codes)',
        { replacements: { codes }, transaction },
      );
      const collegeIds = colleges.map((c) => c.id);

      if (collegeIds.length > 0) {
        const [ccs] = await queryInterface.sequelize.query(
          'SELECT id FROM college_courses WHERE college_id IN (:collegeIds)',
          { replacements: { collegeIds }, transaction },
        );
        const ccIds = ccs.map((r) => r.id);

        if (ccIds.length > 0) {
          const [offerings] = await queryInterface.sequelize.query(
            'SELECT id FROM college_course_offerings WHERE college_course_id IN (:ccIds)',
            { replacements: { ccIds }, transaction },
          );
          const offeringIds = offerings.map((r) => r.id);

          if (offeringIds.length > 0) {
            await queryInterface.bulkDelete(
              'course_intakes',
              { college_course_offering_id: offeringIds },
              { transaction },
            );
            await queryInterface.bulkDelete(
              'college_course_offerings',
              { id: offeringIds },
              { transaction },
            );
          }

          await queryInterface.bulkDelete(
            'college_courses',
            { id: ccIds },
            { transaction },
          );
        }

        await queryInterface.bulkDelete(
          'affiliations',
          { college_id: collegeIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'college_admission_routes',
          { college_id: collegeIds },
          { transaction },
        );
        await queryInterface.bulkDelete(
          'colleges',
          { id: collegeIds },
          { transaction },
        );
      }

      // 4. Seed sample COLLEGE_ADMIN, COLLEGE_STAFF, and SECTION_STAFF login accounts
      const adminPasswordHash = await bcrypt.hash('CollegeAdmin@123', 12);
      const staffPasswordHash = await bcrypt.hash('CollegeStaff@123', 12);
      const sectionPasswordHash = await bcrypt.hash('SectionStaff@123', 12);

      const [roles] = await queryInterface.sequelize.query(
        "SELECT id, code FROM roles WHERE code IN ('COLLEGE_ADMIN', 'COLLEGE_STAFF', 'SECTION_STAFF')",
        { transaction },
      );
      const adminRole = roles.find((r) => r.code === 'COLLEGE_ADMIN');
      const staffRole = roles.find((r) => r.code === 'COLLEGE_STAFF');
      const sectionRole = roles.find((r) => r.code === 'SECTION_STAFF');

      const ensureAccount = async (collegeId, account, roleId, passwordHash, isPrimary) => {
        const [existingUsers] = await queryInterface.sequelize.query(
          'SELECT id FROM users WHERE email = :email LIMIT 1',
          { replacements: { email: account.email }, transaction },
        );

        let userId;
        if (existingUsers.length > 0) {
          userId = existingUsers[0].id;
        } else {
          await queryInterface.bulkInsert(
            'users',
            [
              {
                public_id: crypto.randomUUID(),
                full_name: account.full_name,
                email: account.email,
                mobile: account.mobile,
                password_hash: passwordHash,
                status: 'ACTIVE',
                email_verified_at: now,
                created_at: now,
                updated_at: now,
              },
            ],
            { transaction },
          );
          const [inserted] = await queryInterface.sequelize.query(
            'SELECT id FROM users WHERE email = :email LIMIT 1',
            { replacements: { email: account.email }, transaction },
          );
          userId = inserted[0].id;
        }

        const [existingUr] = await queryInterface.sequelize.query(
          'SELECT id FROM user_roles WHERE user_id = :userId AND role_id = :roleId LIMIT 1',
          { replacements: { userId, roleId }, transaction },
        );
        if (existingUr.length === 0) {
          await queryInterface.bulkInsert(
            'user_roles',
            [{ user_id: userId, role_id: roleId, assigned_at: now }],
            { transaction },
          );
        }

        if (collegeId) {
          const [existingAssign] = await queryInterface.sequelize.query(
            'SELECT id FROM user_college_assignments WHERE user_id = :userId AND college_id = :collegeId AND revoked_at IS NULL LIMIT 1',
            { replacements: { userId, collegeId }, transaction },
          );
          if (existingAssign.length === 0) {
            await queryInterface.bulkInsert(
              'user_college_assignments',
              [{ user_id: userId, college_id: collegeId, is_primary: isPrimary, assigned_at: now }],
              { transaction },
            );
          }
        }
      };

      if (adminRole && staffRole) {
        for (const entry of SAMPLE_COLLEGE_ACCOUNTS) {
          const [colRows] = await queryInterface.sequelize.query(
            'SELECT id FROM colleges WHERE college_code = :code LIMIT 1',
            { replacements: { code: entry.college_code }, transaction },
          );
          if (colRows.length === 0) continue;
          const collegeId = colRows[0].id;
          await ensureAccount(collegeId, entry.admin, adminRole.id, adminPasswordHash, true);
          if (entry.staff) {
            await ensureAccount(collegeId, entry.staff, staffRole.id, staffPasswordHash, false);
          }
        }
      }

      if (sectionRole) {
        await ensureAccount(
          null,
          {
            full_name: 'UG Admission Section Officer',
            email: 'section.ug@ku-sample.ac.in',
            mobile: '9847301001',
          },
          sectionRole.id,
          sectionPasswordHash,
          false,
        );
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};
