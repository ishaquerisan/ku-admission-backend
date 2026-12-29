'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. preference_list_versions
    await queryInterface.createTable('preference_list_versions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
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
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      status: {
        type: Sequelize.ENUM('DRAFT', 'SUBMITTED', 'LOCKED', 'REOPENED', 'SUPERSEDED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      submitted_at: { type: Sequelize.DATE, allowNull: true },
      locked_at: { type: Sequelize.DATE, allowNull: true },
      reopen_reason: { type: Sequelize.TEXT, allowNull: true },
      reopened_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'preference_list_versions',
      ['application_id', 'admission_cycle_id', 'version_number'],
      { unique: true, name: 'uq_pref_list_app_cycle_ver' },
    );

    // 2. student_preference_entries
    await queryInterface.createTable('student_preference_entries', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      preference_list_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'preference_list_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'college_course_offerings', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      priority_order: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      eligibility_status: { type: Sequelize.STRING(60), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'student_preference_entries',
      ['preference_list_version_id', 'course_offering_id'],
      { unique: true, name: 'uq_pref_entry_ver_offering' },
    );

    // 3. allotment_policy_versions
    await queryInterface.createTable('allotment_policy_versions', {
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
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      policy_name: { type: Sequelize.STRING(200), allowNull: false },
      include_reserved_in_general: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      allow_category_upgrades: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      allow_open_upgrades: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      freeze_first_preference: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      require_locked_preferences: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      enable_conversion_in_round: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      category_processing_order: { type: Sequelize.JSON, allowNull: true },
      max_reconciliation_iterations: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 50 },
      status: {
        type: Sequelize.ENUM('DRAFT', 'APPROVED', 'PUBLISHED', 'SUPERSEDED'),
        allowNull: false,
        defaultValue: 'PUBLISHED',
      },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 4. allotment_rounds
    await queryInterface.createTable('allotment_rounds', {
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
      round_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      round_code: { type: Sequelize.STRING(60), allowNull: false },
      round_name: { type: Sequelize.STRING(180), allowNull: false },
      round_type: {
        type: Sequelize.ENUM('TRIAL', 'FIRST', 'SECOND', 'THIRD', 'SUPPLEMENTARY', 'SPECIAL'),
        allowNull: false,
        defaultValue: 'FIRST',
      },
      allow_preference_edit: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      allow_upgrades: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      enable_vacancy_conversion: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: {
        type: Sequelize.ENUM('DRAFT', 'OPEN', 'CLOSED', 'PUBLISHED', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      opens_at: { type: Sequelize.DATE, allowNull: true },
      closes_at: { type: Sequelize.DATE, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 5. allotment_runs
    await queryInterface.createTable('allotment_runs', {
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
      allotment_round_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'allotment_rounds', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'allotment_policy_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      run_number: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      run_mode: {
        type: Sequelize.ENUM('TRIAL', 'OFFICIAL'),
        allowNull: false,
        defaultValue: 'TRIAL',
      },
      status: {
        type: Sequelize.ENUM(
          'DRAFT',
          'RUNNING',
          'COMPLETED',
          'VALIDATION_PASSED',
          'NEEDS_REVIEW',
          'SUBMITTED',
          'APPROVED',
          'REJECTED',
          'PUBLISHED',
          'FAILED',
          'CANCELLED',
        ),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      iterations_executed: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      total_candidates: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      allotted_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      upgraded_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      unallotted_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      total_seats: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      vacant_seats: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      input_snapshot: { type: Sequelize.JSON, allowNull: true },
      validation_report: { type: Sequelize.JSON, allowNull: true },
      pool_summary_snapshot: { type: Sequelize.JSON, allowNull: true },
      error_summary: { type: Sequelize.TEXT, allowNull: true },
      started_at: { type: Sequelize.DATE, allowNull: true },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      executed_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 6. allotment_run_phases
    await queryInterface.createTable('allotment_run_phases', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      allotment_run_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'allotment_runs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      iteration: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      phase_code: { type: Sequelize.STRING(60), allowNull: false },
      allocations_made: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      upgrades_made: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      seats_released: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      diagnostics: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 7. allotment_results
    await queryInterface.createTable('allotment_results', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      allotment_run_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'allotment_runs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'college_course_offerings', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      pool_code: { type: Sequelize.STRING(60), allowNull: true },
      category_code: { type: Sequelize.STRING(60), allowNull: true },
      seat_type: { type: Sequelize.STRING(30), allowNull: true },
      allotted_priority: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      rank_used: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      rank_list_type_used: { type: Sequelize.STRING(40), allowNull: true },
      allotment_phase: { type: Sequelize.STRING(60), allowNull: true },
      iteration: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      result_status: {
        type: Sequelize.ENUM('ALLOTTED', 'UPGRADED', 'RETAINED', 'UNALLOTTED'),
        allowNull: false,
      },
      previous_seat_released: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      decision_trace: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'allotment_results',
      ['allotment_run_id', 'application_id'],
      { unique: true, name: 'uq_allotment_result_run_app' },
    );

    // 8. student_allotments (authoritative published official allotments only — never trial!)
    await queryInterface.createTable('student_allotments', {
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
      allotment_round_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'allotment_rounds', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      allotment_run_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'allotment_runs', key: 'id' },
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
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'college_course_offerings', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      pool_code: { type: Sequelize.STRING(60), allowNull: false },
      category_code: { type: Sequelize.STRING(60), allowNull: false },
      seat_type: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'REGULAR' },
      allotted_priority: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      rank_used: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      status: {
        type: Sequelize.ENUM('ACTIVE', 'UPGRADED_OUT', 'ACCEPTED', 'JOINED', 'CANCELLED', 'WITHDRAWN'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      allotted_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'student_allotments',
      ['admission_cycle_id', 'application_id', 'is_current'],
      { name: 'idx_student_allotments_cycle_app_current' },
    );

    // 9. seat_pool_movements (append-only seat movement ledger)
    await queryInterface.createTable('seat_pool_movements', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      allotment_run_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'allotment_runs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      iteration: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      phase_code: { type: Sequelize.STRING(60), allowNull: false },
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'college_course_offerings', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      pool_key: { type: Sequelize.STRING(120), allowNull: false },
      event_type: {
        type: Sequelize.ENUM('ALLOCATE', 'RELEASE', 'UPGRADE_TRANSFER', 'CANCEL', 'CONVERT', 'RESTORE'),
        allowNull: false,
      },
      application_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      available_before: { type: Sequelize.INTEGER, allowNull: false },
      available_after: { type: Sequelize.INTEGER, allowNull: false },
      reason_code: { type: Sequelize.STRING(100), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 10. allotment_publications
    await queryInterface.createTable('allotment_publications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      allotment_run_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'allotment_runs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      publication_reference: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      publication_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      published_at: { type: Sequelize.DATE, allowNull: false },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('allotment_publications');
    await queryInterface.dropTable('seat_pool_movements');
    await queryInterface.dropTable('student_allotments');
    await queryInterface.dropTable('allotment_results');
    await queryInterface.dropTable('allotment_run_phases');
    await queryInterface.dropTable('allotment_runs');
    await queryInterface.dropTable('allotment_rounds');
    await queryInterface.dropTable('allotment_policy_versions');
    await queryInterface.dropTable('student_preference_entries');
    await queryInterface.dropTable('preference_list_versions');
  },
};
