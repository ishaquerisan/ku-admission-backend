'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');

/**
 * Idempotently seeds sample COLLEGE_ADMIN accounts for all 10 sample colleges
 * (from 20260101000010-seed-sample-colleges-and-courses.js) plus 3 sample
 * COLLEGE_STAFF accounts for testing role-based access in the College Portal.
 *
 * Default development passwords:
 *   - College Admin : CollegeAdmin@123
 *   - College Staff : CollegeStaff@123
 */

const SAMPLE_COLLEGE_ACCOUNTS = [
  {
    college_code: 'KU-GCK',
    admin: {
      full_name: 'Dr. Ramesh Babu K. (Brennen Admin)',
      email: 'admin.gck@ku-sample.ac.in',
      mobile: '9847101001',
    },
    staff: {
      full_name: 'Meera Krishnan (Brennen Staff)',
      email: 'staff.gck@ku-sample.ac.in',
      mobile: '9847201001',
    },
  },
  {
    college_code: 'KU-GCKSD',
    admin: {
      full_name: 'Dr. Anitha Kumari P. (GC Kasaragod Admin)',
      email: 'admin.gcksd@ku-sample.ac.in',
      mobile: '9847101002',
    },
    staff: {
      full_name: 'Suresh Nair (GC Kasaragod Staff)',
      email: 'staff.gcksd@ku-sample.ac.in',
      mobile: '9847201002',
    },
  },
  {
    college_code: 'KU-GCM',
    admin: {
      full_name: 'Dr. Manoj Kumar V. (GC Mananthavady Admin)',
      email: 'admin.gcm@ku-sample.ac.in',
      mobile: '9847101003',
    },
  },
  {
    college_code: 'KU-SNC',
    admin: {
      full_name: 'SN College Kannur Admin',
      email: 'admin.snc@ku-sample.ac.in',
      mobile: '9847101004',
    },
    staff: {
      full_name: 'Anjali Menon (SN College Staff)',
      email: 'staff.snc@ku-sample.ac.in',
      mobile: '9847201004',
    },
  },
  {
    college_code: 'KU-NMC',
    admin: {
      full_name: 'Nirmalagiri College Admin',
      email: 'admin.nmc@ku-sample.ac.in',
      mobile: '9847101005',
    },
  },
  {
    college_code: 'KU-NAM',
    admin: {
      full_name: 'NAM College Kallikkandy Admin',
      email: 'admin.nam@ku-sample.ac.in',
      mobile: '9847101006',
    },
  },
  {
    college_code: 'KU-PYC',
    admin: {
      full_name: 'Payyanur College Admin',
      email: 'admin.pyc@ku-sample.ac.in',
      mobile: '9847101007',
    },
  },
  {
    college_code: 'KU-CASP',
    admin: {
      full_name: 'CAS Pattuvam (IHRD) Admin',
      email: 'admin.casp@ku-sample.ac.in',
      mobile: '9847101008',
    },
  },
  {
    college_code: 'KU-DPAS',
    admin: {
      full_name: 'De Paul Edathotty Admin',
      email: 'admin.dpas@ku-sample.ac.in',
      mobile: '9847101009',
    },
  },
  {
    college_code: 'KU-MMAS',
    admin: {
      full_name: 'Malabar Self-Financing College Admin',
      email: 'admin.mmas@ku-sample.ac.in',
      mobile: '9847101010',
    },
  },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const adminPasswordHash = await bcrypt.hash('CollegeAdmin@123', 12);
    const staffPasswordHash = await bcrypt.hash('CollegeStaff@123', 12);

    const [roles] = await queryInterface.sequelize.query(
      "SELECT id, code FROM roles WHERE code IN ('COLLEGE_ADMIN', 'COLLEGE_STAFF')",
    );
    const adminRole = roles.find((r) => r.code === 'COLLEGE_ADMIN');
    const staffRole = roles.find((r) => r.code === 'COLLEGE_STAFF');
    if (!adminRole || !staffRole) {
      throw new Error('COLLEGE_ADMIN / COLLEGE_STAFF roles not found. Run base seeders first.');
    }

    const ensureAccount = async (collegeId, account, roleId, passwordHash, isPrimary) => {
      const [existingUsers] = await queryInterface.sequelize.query(
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        { replacements: [account.email] },
      );

      let userId;
      if (existingUsers.length > 0) {
        userId = existingUsers[0].id;
      } else {
        await queryInterface.bulkInsert('users', [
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
        ]);
        const [inserted] = await queryInterface.sequelize.query(
          'SELECT id FROM users WHERE email = ? LIMIT 1',
          { replacements: [account.email] },
        );
        userId = inserted[0].id;
      }

      const [existingUserRole] = await queryInterface.sequelize.query(
        'SELECT id FROM user_roles WHERE user_id = ? AND role_id = ? LIMIT 1',
        { replacements: [userId, roleId] },
      );
      if (existingUserRole.length === 0) {
        await queryInterface.bulkInsert('user_roles', [
          {
            user_id: userId,
            role_id: roleId,
            assigned_at: now,
          },
        ]);
      }

      const [existingAssignment] = await queryInterface.sequelize.query(
        'SELECT id FROM user_college_assignments WHERE user_id = ? AND college_id = ? AND revoked_at IS NULL LIMIT 1',
        { replacements: [userId, collegeId] },
      );
      if (existingAssignment.length === 0) {
        await queryInterface.bulkInsert('user_college_assignments', [
          {
            user_id: userId,
            college_id: collegeId,
            is_primary: isPrimary,
            assigned_at: now,
          },
        ]);
      }
    };

    for (const entry of SAMPLE_COLLEGE_ACCOUNTS) {
      const [colleges] = await queryInterface.sequelize.query(
        'SELECT id FROM colleges WHERE college_code = ? LIMIT 1',
        { replacements: [entry.college_code] },
      );
      if (colleges.length === 0) continue;
      const collegeId = colleges[0].id;

      await ensureAccount(collegeId, entry.admin, adminRole.id, adminPasswordHash, true);
      if (entry.staff) {
        await ensureAccount(collegeId, entry.staff, staffRole.id, staffPasswordHash, false);
      }
    }
  },

  async down() {
    // Non-destructive rollback
  },
};
