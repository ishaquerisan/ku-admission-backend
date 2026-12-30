'use strict';

/**
 * Ensures SECTION_STAFF role has all permissions required for
 * 3.4 Section Module functional requirements so Super Admin can toggle
 * any subset per individual Section Staff officer via staff_permissions.
 */
const SECTION_MODULE_PERMISSION_CODES = [
  // 1. Live admission statistics
  'dashboard.read',
  'admission_reports.view',
  'section.dashboard.view',
  'section.statistics.view',
  'section.work_queue.view',
  'section.reports.export',
  // 2. Verify and edit student profiles
  'section.students.view',
  'section.students.verify',
  'section.students.edit',
  'applications.read',
  'applications.search',
  'applications.view_documents',
  'student_profiles.read',
  'student_profiles.search',
  // 3. Process correction requests
  'section.corrections.process',
  // 4. Handle refunds
  'section.refunds.view',
  'section.refunds.process',
  'payment.view_university_scope',
  'payment.reconcile',
  // 5. Manage affiliated colleges and programmes
  'colleges.read',
  'colleges.create',
  'colleges.update',
  'colleges.change_status',
  'courses.read',
  'courses.create',
  'courses.update',
  'courses.change_status',
  'college_course_offerings.read',
  'college_course_offerings.create',
  'college_course_offerings.update',
  'affiliations.read',
  // 6. Perform trial student registration
  'section.trial_registration.manage',
  // 7. Issue re-admit and reconsider memos
  'section.memos.issue',
  'section.memos.approve',
  'defect_memo.view',
  'defect_memo.resolve',
  // 8. Verify and update seat matrices
  'seat_matrix.view',
  'seat_matrix.generate',
  'seat_matrix.validate',
  'seat_matrix.submit',
  'seat_matrix.approve',
  'seat_matrix.adjust.request',
  'seat_matrix.adjust.approve',
  'seat_matrix.publish',
  // 9. Update vacancies during spot admissions
  'college.vacancy.view',
  'college.spot_admission.configure',
  'college.spot_admission.manage',
  'college.students.view',
  'allotment.vacancy.view',
  // Special admission routes
  'section.special_admissions.manage',
];

module.exports = {
  async up(queryInterface) {
    const [roles] = await queryInterface.sequelize.query(
      `SELECT id, code FROM roles WHERE code IN ('SECTION_STAFF', 'SUPER_ADMIN')`,
    );
    const sectionRole = roles.find((r) => r.code === 'SECTION_STAFF');
    if (!sectionRole) return;

    const [perms] = await queryInterface.sequelize.query(
      `SELECT id, code FROM permissions WHERE code IN (${SECTION_MODULE_PERMISSION_CODES.map((c) => `'${c}'`).join(',')})`,
    );

    const [existing] = await queryInterface.sequelize.query(
      `SELECT permission_id FROM role_permissions WHERE role_id = ${sectionRole.id}`,
    );
    const existingSet = new Set(existing.map((e) => Number(e.permission_id)));

    const now = new Date();
    const toInsert = perms
      .filter((p) => !existingSet.has(Number(p.id)))
      .map((p) => ({
        role_id: sectionRole.id,
        permission_id: p.id,
        assigned_at: now,
      }));

    if (toInsert.length > 0) {
      await queryInterface.bulkInsert('role_permissions', toInsert);
    }
  },

  async down() {
    // Non-destructive sync seeder
  },
};
