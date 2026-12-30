'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. admission_fee_schedules (versioned per admission type / cycle)
    await queryInterface.createTable('admission_fee_schedules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      schedule_code: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      schedule_name: { type: Sequelize.STRING(200), allowNull: false },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      category_scope: { type: Sequelize.STRING(60), allowNull: true },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'INR' },
      payment_deadline: { type: Sequelize.DATE, allowNull: true },
      status: {
        type: Sequelize.ENUM('DRAFT', 'PUBLISHED', 'SUPERSEDED', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 2. admission_fee_components
    await queryInterface.createTable('admission_fee_components', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      fee_schedule_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_fee_schedules', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      component_code: { type: Sequelize.STRING(60), allowNull: false },
      component_name: { type: Sequelize.STRING(180), allowNull: false },
      collected_by: {
        type: Sequelize.ENUM('UNIVERSITY', 'COLLEGE'),
        allowNull: false,
        defaultValue: 'UNIVERSITY',
      },
      amount_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      is_refundable: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_mandatory: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 3. admission_confirmations (tracks the 5 independent status dimensions per active student allotment)
    await queryInterface.createTable('admission_confirmations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      student_allotment_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'student_allotments', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      acceptance_reference: { type: Sequelize.STRING(80), allowNull: true, unique: true },
      response_status: {
        type: Sequelize.ENUM('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      responded_at: { type: Sequelize.DATE, allowNull: true },
      response_remarks: { type: Sequelize.TEXT, allowNull: true },
      payment_status: {
        type: Sequelize.ENUM(
          'NOT_REQUIRED',
          'NOT_STARTED',
          'INITIATED',
          'PENDING',
          'SUCCESS',
          'FAILED',
          'RECONCILIATION_REQUIRED',
          'REFUND_PENDING',
          'REFUNDED',
        ),
        allowNull: false,
        defaultValue: 'NOT_STARTED',
      },
      reporting_status: {
        type: Sequelize.ENUM('NOT_REPORTED', 'REPORTED', 'REPORTING_EXPIRED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'NOT_REPORTED',
      },
      reported_at: { type: Sequelize.DATE, allowNull: true },
      reported_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      reporting_method: { type: Sequelize.STRING(60), allowNull: true },
      reporting_remarks: { type: Sequelize.TEXT, allowNull: true },
      document_verification_status: {
        type: Sequelize.ENUM(
          'NOT_STARTED',
          'IN_PROGRESS',
          'DEFECT_ISSUED',
          'CORRECTION_SUBMITTED',
          'VERIFIED',
          'REJECTED',
          'REVIEW_REQUIRED',
        ),
        allowNull: false,
        defaultValue: 'NOT_STARTED',
      },
      joining_status: {
        type: Sequelize.ENUM(
          'NOT_JOINED',
          'TEMPORARILY_JOINED',
          'PERMANENTLY_JOINED',
          'JOINING_CANCELLED',
        ),
        allowNull: false,
        defaultValue: 'NOT_JOINED',
      },
      overall_status: {
        type: Sequelize.STRING(60),
        allowNull: false,
        defaultValue: 'AWAITING_STUDENT_ACCEPTANCE',
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'admission_confirmations',
      ['college_id', 'admission_cycle_id', 'overall_status'],
      { name: 'idx_adm_conf_college_cycle_status' },
    );

    // 4. student_fee_assessments (immutable decimal-safe assessment snapshot)
    await queryInterface.createTable('student_fee_assessments', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_confirmations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      fee_schedule_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'admission_fee_schedules', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      assessment_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      gross_amount_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      waiver_amount_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      net_payable_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      waiver_reason: { type: Sequelize.STRING(255), allowNull: true },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'INR' },
      due_date: { type: Sequelize.DATE, allowNull: true },
      component_breakdown: { type: Sequelize.JSON, allowNull: false },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 5. admission_payment_transactions (SBI e-Pay attempts & server-verified outcomes)
    await queryInterface.createTable('admission_payment_transactions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_confirmations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      fee_assessment_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'student_fee_assessments', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      merchant_order_no: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      sbi_transaction_ref: { type: Sequelize.STRING(100), allowNull: true },
      gateway_mode: {
        type: Sequelize.ENUM('SANDBOX', 'PRODUCTION'),
        allowNull: false,
        defaultValue: 'SANDBOX',
      },
      requested_amount_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'INR' },
      raw_gateway_status: { type: Sequelize.STRING(60), allowNull: true },
      internal_status: {
        type: Sequelize.ENUM(
          'INITIATED',
          'PENDING',
          'SUCCESS',
          'FAILED',
          'CANCELLED',
          'EXPIRED',
          'UNKNOWN',
          'RECONCILIATION_REQUIRED',
          'REFUND_PENDING',
          'PARTIALLY_REFUNDED',
          'REFUNDED',
        ),
        allowNull: false,
        defaultValue: 'INITIATED',
      },
      signature_verified: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      server_verified: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      callback_received_at: { type: Sequelize.DATE, allowNull: true },
      verified_at: { type: Sequelize.DATE, allowNull: true },
      failure_reason: { type: Sequelize.STRING(255), allowNull: true },
      safe_gateway_meta: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 6. admission_payment_receipts (created strictly after server-verified SUCCESS)
    await queryInterface.createTable('admission_payment_receipts', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      payment_transaction_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'admission_payment_transactions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      receipt_number: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      amount_paid_inr: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'INR' },
      issued_at: { type: Sequelize.DATE, allowNull: false },
      receipt_snapshot: { type: Sequelize.JSON, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 7. student_document_verifications (college original physical inspection records)
    await queryInterface.createTable('student_document_verifications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_confirmations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      document_code: { type: Sequelize.STRING(80), allowNull: false },
      document_name: { type: Sequelize.STRING(180), allowNull: false },
      original_inspected: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      copy_matches_original: {
        type: Sequelize.ENUM('YES', 'NO', 'NOT_APPLICABLE'),
        allowNull: false,
        defaultValue: 'NOT_APPLICABLE',
      },
      verification_status: {
        type: Sequelize.ENUM(
          'NOT_REVIEWED',
          'PENDING',
          'VERIFIED',
          'DEFECTIVE',
          'MISSING',
          'NOT_APPLICABLE',
          'REQUIRES_REVIEW',
          'REJECTED',
        ),
        allowNull: false,
        defaultValue: 'NOT_REVIEWED',
      },
      defect_reason_code: { type: Sequelize.STRING(80), allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      verified_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      verified_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 8. defect_memos
    await queryInterface.createTable('defect_memos', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_confirmations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      memo_reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      document_code: { type: Sequelize.STRING(80), allowNull: false },
      defect_reason: { type: Sequelize.TEXT, allowNull: false },
      required_corrective_action: { type: Sequelize.TEXT, allowNull: false },
      response_deadline: { type: Sequelize.DATE, allowNull: true },
      is_blocking_joining: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      status: {
        type: Sequelize.ENUM(
          'DRAFT',
          'ISSUED',
          'DELIVERED',
          'STUDENT_RESPONDED',
          'CORRECTION_SUBMITTED',
          'UNDER_REVIEW',
          'RESOLVED',
          'REJECTED',
          'EXPIRED',
          'CANCELLED',
        ),
        allowNull: false,
        defaultValue: 'ISSUED',
      },
      issued_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      issued_at: { type: Sequelize.DATE, allowNull: false },
      resolved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      resolved_at: { type: Sequelize.DATE, allowNull: true },
      resolution_remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 9. defect_memo_responses
    await queryInterface.createTable('defect_memo_responses', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      defect_memo_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'defect_memos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      student_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      response_text: { type: Sequelize.TEXT, allowNull: false },
      corrected_document_ref: { type: Sequelize.STRING(255), allowNull: true },
      submitted_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 10. student_joining_events (append-only temporary/permanent/conversion/cancel history)
    await queryInterface.createTable('student_joining_events', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_confirmations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      joining_type: {
        type: Sequelize.ENUM('TEMPORARY', 'PERMANENT', 'CONVERT_TO_PERMANENT', 'CANCELLED'),
        allowNull: false,
      },
      pending_conditions: { type: Sequelize.TEXT, allowNull: true },
      provisional_deadline: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      checklist_snapshot: { type: Sequelize.JSON, allowNull: true },
      recorded_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      recorded_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 11. admission_status_history
    await queryInterface.createTable('admission_status_history', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_confirmations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      dimension: { type: Sequelize.STRING(60), allowNull: false },
      from_status: { type: Sequelize.STRING(60), allowNull: true },
      to_status: { type: Sequelize.STRING(60), allowNull: false },
      overall_status_after: { type: Sequelize.STRING(60), allowNull: false },
      actor_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      changed_at: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('admission_status_history');
    await queryInterface.dropTable('student_joining_events');
    await queryInterface.dropTable('defect_memo_responses');
    await queryInterface.dropTable('defect_memos');
    await queryInterface.dropTable('student_document_verifications');
    await queryInterface.dropTable('admission_payment_receipts');
    await queryInterface.dropTable('admission_payment_transactions');
    await queryInterface.dropTable('student_fee_assessments');
    await queryInterface.dropTable('admission_confirmations');
    await queryInterface.dropTable('admission_fee_components');
    await queryInterface.dropTable('admission_fee_schedules');
  },
};
