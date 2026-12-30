'use strict';

const DEFAULT_SETTINGS = [
  {
    key: 'university_display_name',
    value: 'Kannur University',
    value_type: 'STRING',
    description: 'Official university display name shown across the portal.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'portal_title',
    value: 'FYUGP Admission Management Portal',
    value_type: 'STRING',
    description: 'Title displayed in the portal header and authentication screens.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'support_email',
    value: 'admissions-support@kannuruniversity.ac.in',
    value_type: 'STRING',
    description: 'Public helpdesk email address for admission support.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'support_phone',
    value: '+91-497-2715185',
    value_type: 'STRING',
    description: 'Public helpdesk telephone number.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'default_timezone',
    value: 'Asia/Kolkata',
    value_type: 'STRING',
    description: 'Default display timezone for dates and schedules.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'date_display_format',
    value: 'dd MMM yyyy',
    value_type: 'STRING',
    description: 'Standard date display format across the UI.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'logo_asset_path',
    value: '/assets/ku-crest.svg',
    value_type: 'STRING',
    description: 'Configurable path to the university emblem/logo asset.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'maintenance_mode',
    value: 'false',
    value_type: 'BOOLEAN',
    description: 'When enabled, restricts non-super-admin portal operations during maintenance.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'public_help_text',
    value: 'For technical or admission portal assistance, contact the Kannur University Admission Helpdesk during working hours (10:00 AM – 5:00 PM IST).',
    value_type: 'STRING',
    description: 'Help and contact guidance shown on login and support areas.',
    is_sensitive: false,
    is_public: true,
  },
  // Portal operational control toggles
  {
    key: 'student_profile_edit_allowed',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether students can edit their application profile, academic details, and documents. When false, details are read-only.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'student_option_change_allowed',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether students can add, remove, or reorder college-course option preferences. When false, options are read-only.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'student_correction_request_allowed',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether students can submit new data correction requests. When false, students can only view existing requests.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'college_admission_open',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether colleges can record reporting, verify documents, issue defect memos, and record temporary/permanent joining. When false, college admission is closed (read-only).',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'college_spot_admission_open',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether colleges can perform spot admission allocations and vacancy updates. When false, spot admission actions are disabled.',
    is_sensitive: false,
    is_public: true,
  },
  {
    key: 'allotment_fee_payment_open',
    value: 'true',
    value_type: 'BOOLEAN',
    description: 'Controls whether students can pay university allotment confirmation fees. When false, allotment details are visible in read-only mode.',
    is_sensitive: false,
    is_public: true,
  },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    for (const setting of DEFAULT_SETTINGS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM system_settings WHERE `key` = :key LIMIT 1',
        { replacements: { key: setting.key } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('system_settings', [
          {
            ...setting,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('system_settings', {
      key: DEFAULT_SETTINGS.map((s) => s.key),
    });
  },
};
