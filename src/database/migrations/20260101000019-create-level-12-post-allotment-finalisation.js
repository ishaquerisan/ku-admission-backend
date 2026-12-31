'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. post_allotment_closeouts
    await queryInterface.createTable('post_allotment_closeouts', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      closeout_reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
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
      final_allotment_round_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'allotment_rounds', key: 'id' },
      },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      snapshot_summary_json: { type: Sequelize.JSON, allowNull: false },
      status: {
        type: Sequelize.ENUM('PREVIEW', 'CONFIRMED', 'SUPERSEDED'),
        allowNull: false,
        defaultValue: 'CONFIRMED',
      },
      closed_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      closed_at: { type: Sequelize.DATE, allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 2. college_quota_proposals
    await queryInterface.createTable('college_quota_proposals', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      proposal_reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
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
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'college_course_offerings', key: 'id' },
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      seat_matrix_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'seat_matrices', key: 'id' },
      },
      pool_code: { type: Sequelize.STRING(60), allowNull: false },
      category_code: { type: Sequelize.STRING(60), allowNull: false },
      seat_type: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'REGULAR' },
      policy_order_reference: { type: Sequelize.STRING(120), allowNull: false },
      student_consent_recorded: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      evidence_reference: { type: Sequelize.STRING(255), allowNull: true },
      status: {
        type: Sequelize.ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'SUBMITTED',
      },
      proposed_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      submitted_at: { type: Sequelize.DATE, allowNull: true },
      decided_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      decided_at: { type: Sequelize.DATE, allowNull: true },
      decision_remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('college_quota_proposals', ['college_id', 'admission_cycle_id', 'status'], {
      name: 'idx_quota_prop_college_cycle',
    });

    // 3. final_college_submissions
    await queryInterface.createTable('final_college_submissions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      submission_reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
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
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      reconciliation_snapshot_json: { type: Sequelize.JSON, allowNull: false },
      discrepancy_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      status: {
        type: Sequelize.ENUM('SUBMITTED', 'UNDER_SECTION_REVIEW', 'RETURNED_WITH_DISCREPANCIES', 'SECTION_APPROVED'),
        allowNull: false,
        defaultValue: 'SUBMITTED',
      },
      submitted_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      submitted_at: { type: Sequelize.DATE, allowNull: false },
      reviewed_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      reviewed_at: { type: Sequelize.DATE, allowNull: true },
      review_remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 4. final_admission_datasets
    await queryInterface.createTable('final_admission_datasets', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      dataset_code: { type: Sequelize.STRING(80), allowNull: false, unique: true },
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
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      included_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      held_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      excluded_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      status: {
        type: Sequelize.ENUM('DRAFT_SNAPSHOT', 'APPROVED', 'LOCKED', 'SUPERSEDED'),
        allowNull: false,
        defaultValue: 'DRAFT_SNAPSHOT',
      },
      generated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      generated_at: { type: Sequelize.DATE, allowNull: false },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      locked_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      locked_at: { type: Sequelize.DATE, allowNull: true },
      approval_reference: { type: Sequelize.STRING(120), allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 5. final_joined_student_records
    await queryInterface.createTable('final_joined_student_records', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      dataset_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'final_admission_datasets', key: 'id' },
        onDelete: 'CASCADE',
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'college_course_offerings', key: 'id' },
      },
      admission_source: {
        type: Sequelize.ENUM('CENTRAL_ALLOTMENT', 'COLLEGE_QUOTA', 'SPOT_ADMISSION'),
        allowNull: false,
      },
      reconciliation_bucket: {
        type: Sequelize.ENUM('INCLUDED_EXAM_READY', 'HELD', 'EXCLUDED'),
        allowNull: false,
      },
      reason_text: { type: Sequelize.TEXT, allowNull: true },
      exam_payload_json: { type: Sequelize.JSON, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('final_joined_student_records', ['dataset_id', 'reconciliation_bucket'], {
      name: 'idx_final_joined_dataset_bucket',
    });

    // 6. post_lock_amendments
    await queryInterface.createTable('post_lock_amendments', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      amendment_reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      dataset_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'final_admission_datasets', key: 'id' },
      },
      joined_record_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'final_joined_student_records', key: 'id' },
      },
      field_name: { type: Sequelize.STRING(100), allowNull: false },
      old_value: { type: Sequelize.TEXT, allowNull: true },
      new_value: { type: Sequelize.TEXT, allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: false },
      status: {
        type: Sequelize.ENUM('PENDING_APPROVAL', 'APPROVED_APPLIED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING_APPROVAL',
      },
      requested_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 7. exam_handoff_batches (Idempotent export / downstream sync log)
    await queryInterface.createTable('exam_handoff_batches', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      batch_code: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      idempotency_key: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      dataset_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'final_admission_datasets', key: 'id' },
      },
      exported_record_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      format: { type: Sequelize.ENUM('JSON', 'CSV'), allowNull: false, defaultValue: 'JSON' },
      exported_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      exported_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('exam_handoff_batches');
    await queryInterface.dropTable('post_lock_amendments');
    await queryInterface.dropTable('final_joined_student_records');
    await queryInterface.dropTable('final_admission_datasets');
    await queryInterface.dropTable('final_college_submissions');
    await queryInterface.dropTable('college_quota_proposals');
    await queryInterface.dropTable('post_allotment_closeouts');
  },
};
