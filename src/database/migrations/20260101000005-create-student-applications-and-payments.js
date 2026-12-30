'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    // 1. student_contact_verifications
    await queryInterface.createTable('student_contact_verifications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      channel: { type: Sequelize.ENUM('EMAIL', 'SMS'), allowNull: false },
      destination_masked: { type: Sequelize.STRING(191), allowNull: false },
      otp_hash: { type: Sequelize.CHAR(64), allowNull: false },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      attempt_count: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      resend_count: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      last_sent_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      verified_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('student_contact_verifications', ['user_id', 'channel'], { name: 'idx_contact_verif_user_channel' });

    // 2. student_profiles
    await queryInterface.createTable('student_profiles', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, unique: true, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      full_name: { type: Sequelize.STRING(150), allowNull: false },
      date_of_birth: { type: Sequelize.DATEONLY, allowNull: true },
      gender: { type: Sequelize.ENUM('FEMALE', 'MALE', 'TRANSGENDER', 'PREFER_NOT_TO_SAY'), allowNull: true },
      nationality: { type: Sequelize.STRING(80), allowNull: true, defaultValue: 'Indian' },
      place_of_birth: { type: Sequelize.STRING(120), allowNull: true },
      alternate_mobile: { type: Sequelize.STRING(20), allowNull: true },
      guardian_name: { type: Sequelize.STRING(150), allowNull: true },
      guardian_mobile: { type: Sequelize.STRING(20), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 3. student_addresses
    await queryInterface.createTable('student_addresses', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      student_profile_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'student_profiles', key: 'id' }, onDelete: 'CASCADE' },
      address_type: { type: Sequelize.ENUM('COMMUNICATION', 'PERMANENT'), allowNull: false },
      address_line_1: { type: Sequelize.STRING(255), allowNull: false },
      address_line_2: { type: Sequelize.STRING(255), allowNull: true },
      locality: { type: Sequelize.STRING(120), allowNull: true },
      post_office: { type: Sequelize.STRING(120), allowNull: true },
      pin_code: { type: Sequelize.STRING(16), allowNull: false },
      district: { type: Sequelize.STRING(100), allowNull: false },
      state: { type: Sequelize.STRING(100), allowNull: false, defaultValue: 'Kerala' },
      country_code: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'IN' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('student_addresses', {
      fields: ['student_profile_id', 'address_type'],
      type: 'unique',
      name: 'uq_student_addresses_profile_type',
    });

    // 4. application_window_configs
    await queryInterface.createTable('application_window_configs', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      academic_year_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'academic_years', key: 'id' }, onDelete: 'RESTRICT' },
      application_route_code: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'CAP_FYUGP' },
      route_name: { type: Sequelize.STRING(150), allowNull: false, defaultValue: 'Centralised Allotment Process (FYUGP)' },
      opens_at: { type: Sequelize.DATE, allowNull: false },
      closes_at: { type: Sequelize.DATE, allowNull: false },
      late_submission_closes_at: { type: Sequelize.DATE, allowNull: true },
      status: { type: Sequelize.ENUM('DRAFT', 'SCHEDULED', 'OPEN', 'CLOSED', 'CANCELLED'), allowNull: false, defaultValue: 'DRAFT' },
      allow_new_applications: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      allow_draft_edits_after_close: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      allow_submissions_after_close: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      payment_required: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      declaration_version: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'v1.0' },
      declaration_text: { type: Sequelize.TEXT, allowNull: false },
      configuration_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('application_window_configs', {
      fields: ['academic_year_id', 'application_route_code'],
      type: 'unique',
      name: 'uq_app_window_year_route',
    });

    // 5. applications
    await queryInterface.createTable('applications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      application_number: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      student_profile_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'student_profiles', key: 'id' }, onDelete: 'RESTRICT' },
      academic_year_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'academic_years', key: 'id' }, onDelete: 'RESTRICT' },
      application_route_code: { type: Sequelize.STRING(60), allowNull: false },
      application_variant_code: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'PRIMARY' },
      status: {
        type: Sequelize.ENUM('DRAFT', 'READY_FOR_SUBMISSION', 'SUBMITTED', 'AWAITING_PAYMENT', 'COMPLETED', 'WITHDRAWN', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      payment_status: {
        type: Sequelize.ENUM('NOT_REQUIRED', 'PENDING', 'PAID', 'FAILED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      current_step: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'personal' },
      completion_percentage: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      submitted_at: { type: Sequelize.DATE, allowNull: true },
      locked_at: { type: Sequelize.DATE, allowNull: true },
      declaration_accepted_at: { type: Sequelize.DATE, allowNull: true },
      declaration_version: { type: Sequelize.STRING(32), allowNull: true },
      submitted_snapshot_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      admission_type_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'admission_types', key: 'id' }, onDelete: 'RESTRICT' },
      admission_cycle_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'admission_cycles', key: 'id' }, onDelete: 'SET NULL' },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('applications', {
      fields: ['student_profile_id', 'academic_year_id', 'application_route_code', 'application_variant_code'],
      type: 'unique',
      name: 'uq_applications_student_year_route_variant',
    });
    await queryInterface.addIndex('applications', ['academic_year_id', 'status'], { name: 'idx_applications_year_status' });
    await queryInterface.addIndex('applications', ['submitted_at'], { name: 'idx_applications_submitted_at' });

    // 6. application_academic_records
    await queryInterface.createTable('application_academic_records', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, unique: true, references: { model: 'applications', key: 'id' }, onDelete: 'CASCADE' },
      education_board_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'education_boards', key: 'id' }, onDelete: 'RESTRICT' },
      examination_scheme_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'examination_schemes', key: 'id' }, onDelete: 'RESTRICT' },
      board_stream_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'board_streams', key: 'id' }, onDelete: 'RESTRICT' },
      academic_stream_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'academic_streams', key: 'id' }, onDelete: 'RESTRICT' },
      qualifying_exam_name: { type: Sequelize.STRING(150), allowNull: false },
      register_number: { type: Sequelize.STRING(80), allowNull: false },
      passing_year: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false },
      result_status: { type: Sequelize.ENUM('PASSED', 'RESULT_AWAITED'), allowNull: false, defaultValue: 'PASSED' },
      institution_name: { type: Sequelize.STRING(200), allowNull: true },
      institution_district: { type: Sequelize.STRING(100), allowNull: true },
      attempt_count: { type: Sequelize.TINYINT.UNSIGNED, allowNull: true, defaultValue: 1 },
      is_betterment_exam: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      total_obtained_marks: { type: Sequelize.DECIMAL(8, 2), allowNull: true },
      total_maximum_marks: { type: Sequelize.DECIMAL(8, 2), allowNull: true },
      grade_or_result: { type: Sequelize.STRING(40), allowNull: true },
      configuration_snapshot: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 7. application_subject_marks
    await queryInterface.createTable('application_subject_marks', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      application_academic_record_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'application_academic_records', key: 'id' }, onDelete: 'CASCADE' },
      academic_subject_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'academic_subjects', key: 'id' }, onDelete: 'RESTRICT' },
      board_stream_subject_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'board_stream_subjects', key: 'id' }, onDelete: 'RESTRICT' },
      subject_code_snapshot: { type: Sequelize.STRING(50), allowNull: false },
      subject_name_snapshot: { type: Sequelize.STRING(180), allowNull: false },
      is_language_snapshot: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      language_type_snapshot: { type: Sequelize.STRING(40), allowNull: true },
      marks_structure_snapshot: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'TOTAL_ONLY' },
      theory_max_snapshot: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      practical_max_snapshot: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      internal_max_snapshot: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      maximum_marks_snapshot: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      theory_obtained: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
      practical_obtained: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
      internal_obtained: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
      obtained_marks: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
      grade_value: { type: Sequelize.STRING(20), allowNull: true },
      is_optional: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('application_subject_marks', {
      fields: ['application_academic_record_id', 'board_stream_subject_id'],
      type: 'unique',
      name: 'uq_app_subject_marks_record_bss',
    });

    // 8. application_claims
    await queryInterface.createTable('application_claims', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'applications', key: 'id' }, onDelete: 'CASCADE' },
      claim_type: { type: Sequelize.ENUM('RESERVATION', 'WEIGHTAGE', 'SPECIAL_CATEGORY'), allowNull: false },
      claim_code: { type: Sequelize.STRING(60), allowNull: false },
      certificate_number: { type: Sequelize.STRING(120), allowNull: true },
      issuing_authority: { type: Sequelize.STRING(180), allowNull: true },
      issue_date: { type: Sequelize.DATEONLY, allowNull: true },
      valid_until: { type: Sequelize.DATEONLY, allowNull: true },
      claim_data: { type: Sequelize.JSON, allowNull: true },
      status: { type: Sequelize.ENUM('DECLARED', 'DOCUMENT_UPLOADED', 'PENDING_REVIEW'), allowNull: false, defaultValue: 'DECLARED' },
      declared_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('application_claims', ['application_id', 'claim_type'], { name: 'idx_app_claims_app_type' });

    // 9. application_documents
    await queryInterface.createTable('application_documents', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'applications', key: 'id' }, onDelete: 'CASCADE' },
      document_code: { type: Sequelize.STRING(60), allowNull: false },
      original_file_name: { type: Sequelize.STRING(255), allowNull: false },
      storage_key: { type: Sequelize.STRING(255), allowNull: false, unique: true },
      mime_type: { type: Sequelize.STRING(100), allowNull: false },
      file_extension: { type: Sequelize.STRING(20), allowNull: false },
      file_size_bytes: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      checksum: { type: Sequelize.CHAR(64), allowNull: true },
      uploaded_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT' },
      uploaded_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      document_status: { type: Sequelize.ENUM('UPLOADED', 'REPLACED', 'REMOVED'), allowNull: false, defaultValue: 'UPLOADED' },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      replaces_document_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'application_documents', key: 'id' }, onDelete: 'SET NULL' },
      metadata: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('application_documents', ['application_id', 'document_code', 'document_status'], {
      name: 'idx_app_docs_app_code_status',
    });

    // 10. application_declarations
    await queryInterface.createTable('application_declarations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'applications', key: 'id' }, onDelete: 'CASCADE' },
      declaration_code: { type: Sequelize.STRING(60), allowNull: false },
      declaration_version: { type: Sequelize.STRING(32), allowNull: false },
      declaration_text_snapshot: { type: Sequelize.TEXT, allowNull: false },
      accepted_by_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT' },
      accepted_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      ip_address: { type: Sequelize.STRING(64), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, opts);

    // 11. application_status_history
    await queryInterface.createTable('application_status_history', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'applications', key: 'id' }, onDelete: 'CASCADE' },
      from_status: { type: Sequelize.STRING(40), allowNull: true },
      to_status: { type: Sequelize.STRING(40), allowNull: false },
      reason_code: { type: Sequelize.STRING(80), allowNull: true },
      safe_note: { type: Sequelize.STRING(500), allowNull: true },
      changed_by_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      changed_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      correlation_id: { type: Sequelize.STRING(64), allowNull: true },
    }, opts);
    await queryInterface.addIndex('application_status_history', ['application_id', 'changed_at'], { name: 'idx_app_history_app_time' });

    // 12. student_notifications (in-app notification feed)
    await queryInterface.createTable('student_notifications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'applications', key: 'id' }, onDelete: 'CASCADE' },
      event_code: { type: Sequelize.STRING(60), allowNull: false },
      title: { type: Sequelize.STRING(180), allowNull: false },
      message: { type: Sequelize.TEXT, allowNull: false },
      is_read: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('student_notifications', ['user_id', 'is_read'], { name: 'idx_student_notif_user_read' });

    // 13. application_option_preferences
    await queryInterface.createTable('application_option_preferences', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'applications', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      college_course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'college_courses', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'RESTRICT' },
      priority_order: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('application_option_preferences', {
      fields: ['application_id', 'college_course_id'],
      type: 'unique',
      name: 'uq_app_option_pref_app_college_course',
    });
    await queryInterface.addIndex('application_option_preferences', ['application_id', 'priority_order'], {
      name: 'idx_app_option_pref_priority',
    });

    // 14. application_payments
    await queryInterface.createTable('application_payments', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'applications', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      student_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      gateway_provider: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'SBI_EPAY' },
      gateway_mode: { type: Sequelize.ENUM('DUMMY', 'SANDBOX', 'LIVE'), allowNull: false, defaultValue: 'DUMMY' },
      merchant_order_no: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      bank_reference_no: { type: Sequelize.STRING(80), allowNull: true },
      payment_method: { type: Sequelize.ENUM('UPI', 'NET_BANKING', 'DEBIT_CARD', 'CREDIT_CARD'), allowNull: false },
      payment_channel_detail: { type: Sequelize.STRING(120), allowNull: true },
      fee_category: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'GENERAL' },
      amount_inr: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'INR' },
      status: { type: Sequelize.ENUM('INITIATED', 'SUCCESS', 'FAILED', 'REFUNDED'), allowNull: false, defaultValue: 'INITIATED' },
      gateway_status_code: { type: Sequelize.STRING(40), allowNull: true },
      gateway_status_message: { type: Sequelize.STRING(255), allowNull: true },
      receipt_number: { type: Sequelize.STRING(80), allowNull: true, unique: true },
      paid_at: { type: Sequelize.DATE, allowNull: true },
      gateway_payload: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('application_payments', ['application_id'], { name: 'idx_application_payments_application_id' });
    await queryInterface.addIndex('application_payments', ['status'], { name: 'idx_application_payments_status' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('application_payments');
    await queryInterface.dropTable('application_option_preferences');
    await queryInterface.dropTable('student_notifications');
    await queryInterface.dropTable('application_status_history');
    await queryInterface.dropTable('application_declarations');
    await queryInterface.dropTable('application_documents');
    await queryInterface.dropTable('application_claims');
    await queryInterface.dropTable('application_subject_marks');
    await queryInterface.dropTable('application_academic_records');
    await queryInterface.dropTable('applications');
    await queryInterface.dropTable('application_window_configs');
    await queryInterface.dropTable('student_addresses');
    await queryInterface.dropTable('student_profiles');
    await queryInterface.dropTable('student_contact_verifications');
  },
};
