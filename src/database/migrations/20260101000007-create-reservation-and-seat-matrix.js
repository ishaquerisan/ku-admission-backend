'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    // 1. reservation_categories
    await queryInterface.createTable(
      'reservation_categories',
      {
        id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
        code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
        name: { type: Sequelize.STRING(150), allowNull: false },
        rank_list_name: { type: Sequelize.STRING(150), allowNull: true },
        parent_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: true,
          references: { model: 'reservation_categories', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
        category_type: {
          type: Sequelize.ENUM(
            'OPEN',
            'SOCIAL',
            'ECONOMIC',
            'COMMUNITY',
            'DISABILITY',
            'SPECIAL',
            'MANAGEMENT',
            'OTHER',
          ),
          allowNull: false,
          defaultValue: 'SOCIAL',
        },
        seat_type_default: {
          type: Sequelize.ENUM('REGULAR', 'ADDITIONAL'),
          allowNull: false,
          defaultValue: 'REGULAR',
        },
        description: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
        },
      },
      opts,
    );
    await queryInterface.addIndex('reservation_categories', ['parent_id'], {
      name: 'idx_reservation_categories_parent_id',
    });

    // 2. reservation_policy_sets
    await queryInterface.createTable('reservation_policy_sets', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      code: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(200), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      scope_level: {
        type: Sequelize.ENUM(
          'GLOBAL',
          'ADMISSION_TYPE',
          'CYCLE',
          'INSTITUTION_CLASSIFICATION',
          'OFFERING',
          'EXCEPTION',
        ),
        allowNull: false,
        defaultValue: 'INSTITUTION_CLASSIFICATION',
      },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 3. reservation_policy_versions
    await queryInterface.createTable('reservation_policy_versions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      reservation_policy_set_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_policy_sets', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'admission_cycles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      academic_year_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'academic_years', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      rounding_method: {
        type: Sequelize.ENUM(
          'UNCONFIGURED',
          'FLOOR',
          'CEILING',
          'HALF_UP',
          'LARGEST_REMAINDER',
          'FIXED_PRIORITY_REMAINDER',
          'MANUAL_APPROVAL_REQUIRED',
        ),
        allowNull: false,
        defaultValue: 'UNCONFIGURED',
      },
      rounding_config: { type: Sequelize.JSON, allowNull: true },
      effective_from: { type: Sequelize.DATEONLY, allowNull: true },
      effective_to: { type: Sequelize.DATEONLY, allowNull: true },
      status: {
        type: Sequelize.ENUM(
          'DRAFT',
          'SUBMITTED',
          'APPROVED',
          'PUBLISHED',
          'SUPERSEDED',
          'ARCHIVED',
        ),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      source_reference: { type: Sequelize.STRING(255), allowNull: true },
      source_document_ref: { type: Sequelize.STRING(255), allowNull: true },
      policy_notes: { type: Sequelize.TEXT, allowNull: true },
      submitted_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      submitted_at: { type: Sequelize.DATE, allowNull: true },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'reservation_policy_versions',
      ['reservation_policy_set_id', 'version_number'],
      { unique: true, name: 'uq_res_policy_set_version' },
    );

    // 4. reservation_policy_applicability
    await queryInterface.createTable('reservation_policy_applicability', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      reservation_policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_policy_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      college_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'college_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      management_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'management_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      minority_status: { type: Sequelize.BOOLEAN, allowNull: true },
      minority_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'minority_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      institution_category: { type: Sequelize.STRING(100), allowNull: true },
      district: { type: Sequelize.STRING(100), allowNull: true },
      course_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'courses', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      college_course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'college_course_offerings', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      programme_structure_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'programme_structures', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      priority_rank: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 100 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 5. reservation_policy_pools
    await queryInterface.createTable('reservation_policy_pools', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      reservation_policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_policy_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      pool_code: { type: Sequelize.STRING(50), allowNull: false },
      pool_name: { type: Sequelize.STRING(150), allowNull: false },
      pool_type: {
        type: Sequelize.ENUM(
          'OPEN_MERIT',
          'SOCIAL_RESERVATION',
          'MANAGEMENT',
          'COMMUNITY',
          'SPECIAL',
          'OTHER',
        ),
        allowNull: false,
      },
      seat_scope: {
        type: Sequelize.ENUM('WITHIN_SANCTIONED', 'OVER_AND_ABOVE', 'WITHIN_SUB_POOL'),
        allowNull: false,
        defaultValue: 'WITHIN_SANCTIONED',
      },
      base_calculation_scope: {
        type: Sequelize.ENUM('SANCTIONED_INTAKE', 'PARENT_POOL', 'MERIT_POOL'),
        allowNull: false,
        defaultValue: 'SANCTIONED_INTAKE',
      },
      base_percentage: { type: Sequelize.DECIMAL(8, 4), allowNull: true },
      fixed_seat_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      sequence: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_additional: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 6. reservation_pool_allocations
    await queryInterface.createTable('reservation_pool_allocations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      reservation_policy_pool_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_policy_pools', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      reservation_category_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      reservation_subcategory_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'reservation_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      allocation_method: {
        type: Sequelize.ENUM('PERCENTAGE', 'FIXED_COUNT', 'REMAINDER'),
        allowNull: false,
        defaultValue: 'PERCENTAGE',
      },
      allocation_value: { type: Sequelize.DECIMAL(10, 4), allowNull: true },
      percentage_base: {
        type: Sequelize.ENUM('SANCTIONED_INTAKE', 'PARENT_POOL'),
        allowNull: false,
        defaultValue: 'SANCTIONED_INTAKE',
      },
      priority_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 7. reservation_conversion_rules
    await queryInterface.createTable('reservation_conversion_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      reservation_policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_policy_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      source_category_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      target_category_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      conversion_sequence: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      conversion_condition: { type: Sequelize.STRING(255), allowNull: true },
      requires_special_allotment: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      requires_public_notification: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      effective_stage: { type: Sequelize.STRING(80), allowNull: false, defaultValue: 'ALLOTMENT_VACANCY' },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      source_reference: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 8. additional_seat_rules
    await queryInterface.createTable('additional_seat_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      reservation_policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_policy_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      code: { type: Sequelize.STRING(60), allowNull: false },
      name: { type: Sequelize.STRING(180), allowNull: false },
      reservation_category_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      seat_basis: {
        type: Sequelize.ENUM('PERCENTAGE', 'FIXED_COUNT', 'UP_TO_COUNT'),
        allowNull: false,
      },
      seat_value: { type: Sequelize.DECIMAL(10, 4), allowNull: false },
      calculation_base: {
        type: Sequelize.ENUM('SANCTIONED_INTAKE', 'FIXED'),
        allowNull: false,
        defaultValue: 'SANCTIONED_INTAKE',
      },
      unit_scope: {
        type: Sequelize.ENUM(
          'PER_PROGRAMME',
          'PER_COLLEGE',
          'PER_INSTITUTION',
          'PER_CYCLE',
          'PER_DEPARTMENT',
          'OTHER',
        ),
        allowNull: false,
        defaultValue: 'PER_PROGRAMME',
      },
      is_reassignable: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      requires_university_approval: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      priority_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      source_reference: { type: Sequelize.STRING(255), allowNull: true },
      notes: { type: Sequelize.TEXT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 9. seat_matrix_batches
    await queryInterface.createTable('seat_matrix_batches', {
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
      batch_number: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      generation_mode: {
        type: Sequelize.ENUM('PREVIEW', 'OFFICIAL'),
        allowNull: false,
        defaultValue: 'PREVIEW',
      },
      status: {
        type: Sequelize.ENUM(
          'QUEUED',
          'RUNNING',
          'COMPLETED',
          'FAILED',
          'NEEDS_REVIEW',
          'SUBMITTED',
          'APPROVED',
          'PUBLISHED',
        ),
        allowNull: false,
        defaultValue: 'QUEUED',
      },
      total_offerings: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      generated_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      needs_review_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      failed_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      policy_snapshot: { type: Sequelize.JSON, allowNull: true },
      started_at: { type: Sequelize.DATE, allowNull: true },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 10. seat_matrices
    await queryInterface.createTable('seat_matrices', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      seat_matrix_batch_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'seat_matrix_batches', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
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
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'college_course_offerings', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      course_intake_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'course_intakes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      intake_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'reservation_policy_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      sanctioned_intake: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      regular_seat_total: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      additional_seat_total: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      grand_total: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      matrix_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      supersedes_matrix_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      status: {
        type: Sequelize.ENUM(
          'PREVIEW',
          'GENERATED',
          'NEEDS_REVIEW',
          'NEEDS_POLICY_CONFIGURATION',
          'FAILED',
          'SUBMITTED',
          'APPROVED',
          'PUBLISHED',
          'SUPERSEDED',
        ),
        allowNull: false,
        defaultValue: 'PREVIEW',
      },
      validation_issues: { type: Sequelize.JSON, allowNull: true },
      calculation_snapshot: { type: Sequelize.JSON, allowNull: true },
      generated_at: { type: Sequelize.DATE, allowNull: false },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'seat_matrices',
      ['admission_cycle_id', 'course_offering_id', 'is_current'],
      { name: 'idx_seat_matrices_cycle_offering_current' },
    );

    // 11. seat_matrix_details
    await queryInterface.createTable('seat_matrix_details', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      seat_matrix_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'seat_matrices', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      pool_code: { type: Sequelize.STRING(50), allowNull: false },
      pool_name: { type: Sequelize.STRING(150), allowNull: false },
      reservation_category_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'reservation_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      reservation_subcategory_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'reservation_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      seat_type: {
        type: Sequelize.ENUM('REGULAR', 'ADDITIONAL'),
        allowNull: false,
        defaultValue: 'REGULAR',
      },
      calculation_base: { type: Sequelize.DECIMAL(12, 4), allowNull: false, defaultValue: 0 },
      percentage_applied: { type: Sequelize.DECIMAL(8, 4), allowNull: true },
      unrounded_value: { type: Sequelize.DECIMAL(12, 4), allowNull: false, defaultValue: 0 },
      allocated_seat_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      rounding_adjustment: { type: Sequelize.DECIMAL(10, 4), allowNull: false, defaultValue: 0 },
      allocation_sequence: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      policy_rule_reference: { type: Sequelize.STRING(255), allowNull: true },
      explanation: { type: Sequelize.STRING(500), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 12. seat_matrix_adjustments
    await queryInterface.createTable('seat_matrix_adjustments', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      seat_matrix_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'seat_matrices', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      seat_matrix_detail_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'seat_matrix_details', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      previous_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      new_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      adjustment_reason: { type: Sequelize.TEXT, allowNull: false },
      supporting_order_reference: { type: Sequelize.STRING(200), allowNull: false },
      status: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      requested_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      decision_remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 13. seat_matrix_status_history
    await queryInterface.createTable('seat_matrix_status_history', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      seat_matrix_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'seat_matrices', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      from_status: { type: Sequelize.STRING(60), allowNull: true },
      to_status: { type: Sequelize.STRING(60), allowNull: false },
      actor_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      changed_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 14. seat_matrix_acknowledgements (College / Department acknowledgement & discrepancy query)
    await queryInterface.createTable('seat_matrix_acknowledgements', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      seat_matrix_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'seat_matrices', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      action_type: {
        type: Sequelize.ENUM('ACKNOWLEDGED', 'DISCREPANCY_REPORTED'),
        allowNull: false,
      },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      actor_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('seat_matrix_acknowledgements');
    await queryInterface.dropTable('seat_matrix_status_history');
    await queryInterface.dropTable('seat_matrix_adjustments');
    await queryInterface.dropTable('seat_matrix_details');
    await queryInterface.dropTable('seat_matrices');
    await queryInterface.dropTable('seat_matrix_batches');
    await queryInterface.dropTable('additional_seat_rules');
    await queryInterface.dropTable('reservation_conversion_rules');
    await queryInterface.dropTable('reservation_pool_allocations');
    await queryInterface.dropTable('reservation_policy_pools');
    await queryInterface.dropTable('reservation_policy_applicability');
    await queryInterface.dropTable('reservation_policy_versions');
    await queryInterface.dropTable('reservation_policy_sets');
    await queryInterface.dropTable('reservation_categories');
  },
};
