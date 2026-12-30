'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. section_profile_verifications
    await queryInterface.createTable('section_profile_verifications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      field_or_section: { type: Sequelize.STRING(100), allowNull: false },
      outcome: {
        type: Sequelize.ENUM('VERIFIED', 'RETURNED_FOR_CORRECTION', 'REJECTED', 'ESCALATED'),
        allowNull: false,
      },
      remarks: { type: Sequelize.TEXT, allowNull: false },
      evidence_reference: { type: Sequelize.STRING(255), allowNull: true },
      verified_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      verified_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('section_profile_verifications', ['application_id', 'verified_at'], {
      name: 'idx_sec_prof_verif_app',
    });

    // 2. student_correction_requests
    await queryInterface.createTable('student_correction_requests', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      request_number: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      field_name: { type: Sequelize.STRING(100), allowNull: false },
      existing_value: { type: Sequelize.TEXT, allowNull: true },
      requested_value: { type: Sequelize.TEXT, allowNull: false },
      explanation: { type: Sequelize.TEXT, allowNull: false },
      evidence_reference: { type: Sequelize.STRING(255), allowNull: true },
      affects_eligibility_or_index: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      recalculation_triggered: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: {
        type: Sequelize.ENUM(
          'SUBMITTED',
          'UNDER_REVIEW',
          'MORE_INFO_REQUIRED',
          'APPROVED',
          'APPLIED',
          'REJECTED',
          'CLOSED',
        ),
        allowNull: false,
        defaultValue: 'SUBMITTED',
      },
      requested_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      assigned_staff_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      decided_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      decided_at: { type: Sequelize.DATE, allowNull: true },
      decision_remarks: { type: Sequelize.TEXT, allowNull: true },
      applied_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('student_correction_requests', ['admission_cycle_id', 'status'], {
      name: 'idx_corr_req_cycle_status',
    });

    // 3. admission_refund_requests
    await queryInterface.createTable('admission_refund_requests', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      refund_reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      payment_transaction_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'admission_payment_transactions', key: 'id' },
      },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'admission_confirmations', key: 'id' },
      },
      payment_source_type: {
        type: Sequelize.STRING(40),
        allowNull: false,
        defaultValue: 'UNIVERSITY_ADMISSION_FEE',
      },
      application_payment_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'application_payments', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      payment_label: { type: Sequelize.STRING(180), allowNull: true },
      bank_account_holder: { type: Sequelize.STRING(150), allowNull: true },
      bank_name: { type: Sequelize.STRING(150), allowNull: true },
      bank_account_number: { type: Sequelize.STRING(60), allowNull: true },
      bank_ifsc_code: { type: Sequelize.STRING(20), allowNull: true },
      bank_branch: { type: Sequelize.STRING(150), allowNull: true },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      paid_amount_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      requested_amount_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      approved_amount_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
      reason: { type: Sequelize.TEXT, allowNull: false },
      policy_reference: { type: Sequelize.STRING(120), allowNull: true },
      processing_mode: {
        type: Sequelize.ENUM('MANUAL_FINANCE', 'GATEWAY_API'),
        allowNull: false,
        defaultValue: 'MANUAL_FINANCE',
      },
      finance_or_gateway_reference: { type: Sequelize.STRING(120), allowNull: true },
      status: {
        type: Sequelize.ENUM(
          'REQUESTED',
          'UNDER_REVIEW',
          'CLARIFICATION_REQUIRED',
          'APPROVED',
          'INITIATED',
          'RECONCILED_SUCCESS',
          'FAILED',
          'REJECTED',
        ),
        allowNull: false,
        defaultValue: 'REQUESTED',
      },
      requested_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      reviewed_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      reviewed_at: { type: Sequelize.DATE, allowNull: true },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      reconciled_at: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('admission_refund_requests', ['payment_transaction_id', 'status'], {
      name: 'idx_refund_tx_status',
    });

    // 4. trial_registrations (Strictly isolated sandbox — NEVER mixed with live applications)
    await queryInterface.createTable('trial_registrations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      trial_code: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      course_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'courses', key: 'id' },
      },
      candidate_name: { type: Sequelize.STRING(150), allowNull: false },
      sample_payload_json: { type: Sequelize.JSON, allowNull: false },
      simulation_result_json: { type: Sequelize.JSON, allowNull: true },
      status: {
        type: Sequelize.ENUM('ACTIVE_TRIAL', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'ACTIVE_TRIAL',
      },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 5. section_admission_memos (RE_ADMIT & RECONSIDER with maker-checker)
    await queryInterface.createTable('section_admission_memos', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      memo_number: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      memo_type: {
        type: Sequelize.ENUM('RE_ADMIT', 'RECONSIDER'),
        allowNull: false,
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'colleges', key: 'id' },
      },
      course_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'courses', key: 'id' },
      },
      policy_order_reference: { type: Sequelize.STRING(120), allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: false },
      conditions_text: { type: Sequelize.TEXT, allowNull: true },
      valid_until: { type: Sequelize.DATEONLY, allowNull: false },
      status: {
        type: Sequelize.ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'ISSUED', 'REJECTED', 'EXPIRED', 'REVOKED'),
        allowNull: false,
        defaultValue: 'PENDING_APPROVAL',
      },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      issued_at: { type: Sequelize.DATE, allowNull: true },
      decision_remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 6. special_admission_routes (Policy-configured routes: Community, Sports, Disability, Ex-Service, etc.)
    await queryInterface.createTable('special_admission_routes', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      route_code: { type: Sequelize.STRING(60), allowNull: false },
      route_name: { type: Sequelize.STRING(180), allowNull: false },
      route_category: {
        type: Sequelize.ENUM('COMMUNITY_MINORITY', 'SPORTS', 'DISABILITY', 'EX_SERVICE', 'ISLAND_REMOTE', 'LINGUISTIC', 'OTHER_PROSPECTUS'),
        allowNull: false,
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      policy_order_reference: { type: Sequelize.STRING(120), allowNull: false },
      seat_pool_code: { type: Sequelize.STRING(60), allowNull: true },
      is_additional_over_intake: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      participates_in_central_allotment: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      responsible_section: { type: Sequelize.STRING(120), allowNull: false },
      rules_config_json: { type: Sequelize.JSON, allowNull: true },
      status: {
        type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'CLOSED', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 7. special_route_applications
    await queryInterface.createTable('special_route_applications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      route_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'special_admission_routes', key: 'id' },
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      claim_details_json: { type: Sequelize.JSON, allowNull: true },
      evidence_reference: { type: Sequelize.STRING(255), allowNull: true },
      evaluated_score: { type: Sequelize.DECIMAL(10, 4), allowNull: true },
      status: {
        type: Sequelize.ENUM('SUBMITTED', 'UNDER_REVIEW', 'VERIFIED_ELIGIBLE', 'REJECTED', 'ESCALATED'),
        allowNull: false,
        defaultValue: 'SUBMITTED',
      },
      evaluated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      evaluated_at: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('special_route_applications');
    await queryInterface.dropTable('special_admission_routes');
    await queryInterface.dropTable('section_admission_memos');
    await queryInterface.dropTable('trial_registrations');
    await queryInterface.dropTable('admission_refund_requests');
    await queryInterface.dropTable('student_correction_requests');
    await queryInterface.dropTable('section_profile_verifications');
  },
};
