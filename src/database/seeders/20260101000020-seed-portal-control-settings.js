'use strict';

const PORTAL_CONTROL_SETTINGS = [
  {
    key: 'student_profile_edit_allowed',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether students can edit their application profile, academic details, and documents. When false, details are read-only.',
    is_public: true,
    is_sensitive: false,
  },
  {
    key: 'student_option_change_allowed',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether students can add, remove, or reorder college-course option preferences. When false, options are read-only.',
    is_public: true,
    is_sensitive: false,
  },
  {
    key: 'student_correction_request_allowed',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether students can submit new data correction requests. When false, students can only view existing requests.',
    is_public: true,
    is_sensitive: false,
  },
  {
    key: 'college_admission_open',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether colleges can record reporting, verify documents, issue defect memos, and record temporary/permanent joining. When false, college admission is closed (read-only).',
    is_public: true,
    is_sensitive: false,
  },
  {
    key: 'college_spot_admission_open',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether colleges can perform spot admission allocations and vacancy updates. When false, spot admission actions are disabled.',
    is_public: true,
    is_sensitive: false,
  },
  {
    key: 'allotment_fee_payment_open',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether students can pay university allotment confirmation fees. When false, allotment details are visible in read-only mode.',
    is_public: true,
    is_sensitive: false,
  },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const [existing] = await queryInterface.sequelize.query(
      `SELECT \`key\` FROM system_settings WHERE \`key\` IN (${PORTAL_CONTROL_SETTINGS.map((s) => `'${s.key}'`).join(',')})`,
    );
    const existingSet = new Set(existing.map((r) => r.key));

    const toInsert = PORTAL_CONTROL_SETTINGS.filter((s) => !existingSet.has(s.key)).map(
      (s) => ({
        ...s,
        created_at: now,
        updated_at: now,
      }),
    );

    if (toInsert.length > 0) {
      await queryInterface.bulkInsert('system_settings', toInsert);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('system_settings', {
      key: PORTAL_CONTROL_SETTINGS.map((s) => s.key),
    });
  },
};
