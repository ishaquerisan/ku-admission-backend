'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    // 1. calculation_rule_sets
    await queryInterface.createTable('calculation_rule_sets', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      academic_year_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'academic_years', key: 'id' }, onDelete: 'RESTRICT' },
      rule_set_code: { type: Sequelize.STRING(60), allowNull: false },
      name: { type: Sequelize.STRING(180), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      status: { type: Sequelize.ENUM('DRAFT', 'TESTED', 'SUBMITTED', 'APPROVED', 'PUBLISHED', 'RETIRED'), allowNull: false, defaultValue: 'DRAFT' },
      effective_from: { type: Sequelize.DATEONLY, allowNull: true },
      effective_to: { type: Sequelize.DATEONLY, allowNull: true },
      precision_scale: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 4 },
      rounding_mode: { type: Sequelize.ENUM('NONE', 'HALF_UP', 'HALF_EVEN'), allowNull: false, defaultValue: 'HALF_UP' },
      allow_student_preview: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('calculation_rule_sets', {
      fields: ['rule_set_code', 'version_number'],
      type: 'unique',
      name: 'uq_calc_rule_sets_code_ver',
    });

    // 2. programme_eligibility_rules
    await queryInterface.createTable('programme_eligibility_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rule_set_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'calculation_rule_sets', key: 'id' }, onDelete: 'CASCADE' },
      course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT' },
      rule_code: { type: Sequelize.STRING(60), allowNull: false },
      rule_name: { type: Sequelize.STRING(180), allowNull: false },
      required_stream_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'academic_streams', key: 'id' }, onDelete: 'RESTRICT' },
      pass_required: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      minimum_total_marks: { type: Sequelize.DECIMAL(8, 2), allowNull: true },
      minimum_percentage: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      category_relaxation_config: { type: Sequelize.JSON, allowNull: true },
      required_subjects_config: { type: Sequelize.JSON, allowNull: true },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      status: { type: Sequelize.ENUM('ACTIVE', 'PENDING_CONFIRMATION', 'INACTIVE'), allowNull: false, defaultValue: 'ACTIVE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('programme_eligibility_rules', {
      fields: ['rule_set_id', 'course_id'],
      type: 'unique',
      name: 'uq_prog_elig_rule_set_course',
    });

    // 3. board_calculation_rules
    await queryInterface.createTable('board_calculation_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rule_set_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'calculation_rule_sets', key: 'id' }, onDelete: 'CASCADE' },
      education_board_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'education_boards', key: 'id' }, onDelete: 'RESTRICT' },
      examination_scheme_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'examination_schemes', key: 'id' }, onDelete: 'RESTRICT' },
      rule_code: { type: Sequelize.STRING(60), allowNull: false },
      base_total_method: { type: Sequelize.ENUM('SUM_SUBJECTS', 'NORMALIZE_TO_TARGET', 'VHSE_COMPOSITION'), allowNull: false, defaultValue: 'SUM_SUBJECTS' },
      normalization_target: { type: Sequelize.DECIMAL(8, 2), allowNull: true },
      precision_scale: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 4 },
      rounding_mode: { type: Sequelize.ENUM('NONE', 'HALF_UP', 'HALF_EVEN'), allowNull: false, defaultValue: 'NONE' },
      configuration_json: { type: Sequelize.JSON, allowNull: true },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 4. programme_index_rules
    await queryInterface.createTable('programme_index_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rule_set_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'calculation_rule_sets', key: 'id' }, onDelete: 'CASCADE' },
      course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT' },
      education_board_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'education_boards', key: 'id' }, onDelete: 'RESTRICT' },
      examination_scheme_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'examination_schemes', key: 'id' }, onDelete: 'RESTRICT' },
      rule_code: { type: Sequelize.STRING(60), allowNull: false },
      formula_label: { type: Sequelize.STRING(255), allowNull: false },
      subject_adjustment_method: {
        type: Sequelize.ENUM('NONE', 'RAW_SUBJECT_MARK', 'SUBJECT_PERCENTAGE_MULTIPLIER', 'SUBJECT_RAW_MULTIPLIER', 'CUSTOM_OPERANDS'),
        allowNull: false,
        defaultValue: 'RAW_SUBJECT_MARK',
      },
      subject_operands_json: { type: Sequelize.JSON, allowNull: true },
      priority: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 10 },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('programme_index_rules', ['rule_set_id', 'course_id'], { name: 'idx_prog_index_rule_set_course' });

    // 5. weightage_rules
    await queryInterface.createTable('weightage_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rule_set_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'calculation_rule_sets', key: 'id' }, onDelete: 'CASCADE' },
      claim_code: { type: Sequelize.STRING(60), allowNull: false },
      name: { type: Sequelize.STRING(150), allowNull: false },
      bonus_marks: { type: Sequelize.DECIMAL(6, 2), allowNull: false },
      combination_group: { type: Sequelize.STRING(60), allowNull: true },
      max_in_group: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },
      evidence_required: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      eligibility_effect: { type: Sequelize.ENUM('RANKING_ONLY', 'ELIGIBILITY_AND_RANKING'), allowNull: false, defaultValue: 'RANKING_ONLY' },
      priority: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 10 },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 6. attempt_deduction_rules
    await queryInterface.createTable('attempt_deduction_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      rule_set_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, unique: true, references: { model: 'calculation_rule_sets', key: 'id' }, onDelete: 'CASCADE' },
      deduction_per_attempt: { type: Sequelize.DECIMAL(6, 2), allowNull: false, defaultValue: 10.00 },
      maximum_deduction: { type: Sequelize.DECIMAL(6, 2), allowNull: false, defaultValue: 25.00 },
      first_attempt_free: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      exclude_betterment: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 7. calculation_rule_approvals
    await queryInterface.createTable('calculation_rule_approvals', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      rule_set_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'calculation_rule_sets', key: 'id' }, onDelete: 'CASCADE' },
      action: { type: Sequelize.STRING(40), allowNull: false },
      actor_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT' },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, opts);

    // 8. application_course_evaluations
    await queryInterface.createTable('application_course_evaluations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'applications', key: 'id' }, onDelete: 'RESTRICT' },
      course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT' },
      rule_set_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'calculation_rule_sets', key: 'id' }, onDelete: 'RESTRICT' },
      rule_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      evaluation_mode: { type: Sequelize.ENUM('PREVIEW', 'OFFICIAL', 'RECALCULATION'), allowNull: false, defaultValue: 'OFFICIAL' },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      eligibility_status: { type: Sequelize.ENUM('ELIGIBLE', 'NOT_ELIGIBLE', 'CONDITIONALLY_ELIGIBLE', 'REQUIRES_REVIEW', 'NOT_EVALUATED'), allowNull: false },
      calculation_status: { type: Sequelize.ENUM('CALCULATED', 'NOT_ELIGIBLE', 'PENDING_DATA', 'REQUIRES_REVIEW', 'RULE_NOT_CONFIGURED', 'CALCULATION_ERROR', 'SUPERSEDED'), allowNull: false },
      base_index_mark: { type: Sequelize.DECIMAL(12, 4), allowNull: true },
      total_weightage: { type: Sequelize.DECIMAL(10, 4), allowNull: false, defaultValue: 0 },
      attempt_deduction: { type: Sequelize.DECIMAL(10, 4), allowNull: false, defaultValue: 0 },
      other_adjustments: { type: Sequelize.DECIMAL(10, 4), allowNull: false, defaultValue: 0 },
      final_ranking_mark: { type: Sequelize.DECIMAL(12, 4), allowNull: true },
      supersedes_evaluation_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'application_course_evaluations', key: 'id' }, onDelete: 'SET NULL' },
      calculated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      input_snapshot: { type: Sequelize.JSON, allowNull: true },
      result_snapshot: { type: Sequelize.JSON, allowNull: true },
      error_code: { type: Sequelize.STRING(60), allowNull: true },
      error_message_safe: { type: Sequelize.STRING(500), allowNull: true },
      calculation_completed_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('application_course_evaluations', ['application_id', 'course_id', 'is_current'], {
      name: 'idx_app_course_eval_current',
    });

    // 9. calculation_batches
    await queryInterface.createTable('calculation_batches', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      academic_year_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'academic_years', key: 'id' }, onDelete: 'RESTRICT' },
      course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT' },
      rule_set_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'calculation_rule_sets', key: 'id' }, onDelete: 'RESTRICT' },
      status: { type: Sequelize.ENUM('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL_FAILURE', 'FAILED'), allowNull: false, defaultValue: 'QUEUED' },
      total_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      processed_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      success_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      failed_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      review_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      started_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT' },
      started_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      failure_summary: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, opts);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('calculation_batches');
    await queryInterface.dropTable('application_course_evaluations');
    await queryInterface.dropTable('calculation_rule_approvals');
    await queryInterface.dropTable('attempt_deduction_rules');
    await queryInterface.dropTable('weightage_rules');
    await queryInterface.dropTable('programme_index_rules');
    await queryInterface.dropTable('board_calculation_rules');
    await queryInterface.dropTable('programme_eligibility_rules');
    await queryInterface.dropTable('calculation_rule_sets');
  },
};
