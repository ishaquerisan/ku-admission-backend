'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. rank_list_policy_sets
    await queryInterface.createTable('rank_list_policy_sets', {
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
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 2. rank_list_policy_versions
    await queryInterface.createTable('rank_list_policy_versions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rank_list_policy_set_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_policy_sets', key: 'id' },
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
      ranking_scope: {
        type: Sequelize.ENUM(
          'COURSE_ACROSS_COLLEGES',
          'COLLEGE_COURSE',
          'DEPARTMENT_COURSE',
          'PROGRAMME_CENTRE',
          'CUSTOM_APPROVED_SCOPE',
        ),
        allowNull: false,
        defaultValue: 'COLLEGE_COURSE',
      },
      include_reserved_in_general: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      require_published_seat_matrix: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      allow_provisional_claims: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      final_tie_policy: {
        type: Sequelize.ENUM(
          'SAME_RANK',
          'DENSE_RANK',
          'UNIVERSITY_DEFINED_FINAL_RULE',
          'MANUAL_REVIEW',
        ),
        allowNull: false,
        defaultValue: 'SAME_RANK',
      },
      allow_student_self_view: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      show_score_in_public_list: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      inclusion_config: { type: Sequelize.JSON, allowNull: true },
      source_reference: { type: Sequelize.STRING(255), allowNull: true },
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
      'rank_list_policy_versions',
      ['rank_list_policy_set_id', 'version_number'],
      { unique: true, name: 'uq_rank_policy_set_ver' },
    );

    // 3. rank_list_policy_categories
    await queryInterface.createTable('rank_list_policy_categories', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rank_list_policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_policy_versions', key: 'id' },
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
      list_code: { type: Sequelize.STRING(60), allowNull: false },
      list_name: { type: Sequelize.STRING(180), allowNull: false },
      list_type: {
        type: Sequelize.ENUM('CATEGORY', 'SUBCATEGORY', 'COMMUNITY', 'SPECIAL'),
        allowNull: false,
        defaultValue: 'CATEGORY',
      },
      require_verified_claim: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 4. rank_list_tie_break_rules
    await queryInterface.createTable('rank_list_tie_break_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rank_list_policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_policy_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      sequence: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      field_code: {
        type: Sequelize.ENUM(
          'CONCERNED_SUBJECT_MARKS',
          'ENGLISH_MARKS',
          'QUALIFYING_TOTAL',
          'BASE_INDEX_MARK',
          'DATE_OF_BIRTH',
          'ATTEMPT_COUNT',
        ),
        allowNull: false,
      },
      sort_direction: {
        type: Sequelize.ENUM('DESC', 'ASC'),
        allowNull: false,
        defaultValue: 'DESC',
      },
      null_handling: {
        type: Sequelize.ENUM('NULLS_LAST', 'NULLS_FIRST'),
        allowNull: false,
        defaultValue: 'NULLS_LAST',
      },
      source_reference: { type: Sequelize.STRING(255), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 5. rank_list_batches
    await queryInterface.createTable('rank_list_batches', {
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
      policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_policy_versions', key: 'id' },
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
          'REJECTED',
          'PUBLISHED',
        ),
        allowNull: false,
        defaultValue: 'QUEUED',
      },
      total_lists_generated: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      total_entries_ranked: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      total_exclusions: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      validation_report: { type: Sequelize.JSON, allowNull: true },
      error_summary: { type: Sequelize.TEXT, allowNull: true },
      generated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      generated_at: { type: Sequelize.DATE, allowNull: true },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 6. rank_lists
    await queryInterface.createTable('rank_lists', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      batch_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_batches', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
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
      policy_version_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_policy_versions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      rank_list_code: { type: Sequelize.STRING(100), allowNull: false },
      rank_list_name: { type: Sequelize.STRING(255), allowNull: false },
      rank_list_type: {
        type: Sequelize.ENUM('GENERAL', 'CATEGORY', 'SUBCATEGORY', 'COMMUNITY', 'SPECIAL'),
        allowNull: false,
      },
      reservation_category_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'reservation_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      course_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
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
      college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'colleges', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      ranking_scope: { type: Sequelize.STRING(60), allowNull: false },
      list_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      supersedes_rank_list_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      candidate_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      seat_matrix_seats: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      status: {
        type: Sequelize.ENUM(
          'PREVIEW',
          'GENERATED',
          'SUBMITTED',
          'APPROVED',
          'REJECTED',
          'PUBLISHED',
          'SUPERSEDED',
        ),
        allowNull: false,
        defaultValue: 'PREVIEW',
      },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'rank_lists',
      ['admission_cycle_id', 'course_id', 'rank_list_type', 'is_current'],
      { name: 'idx_rank_lists_cycle_course_type' },
    );

    // 7. rank_list_entries
    await queryInterface.createTable('rank_list_entries', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rank_list_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_lists', key: 'id' },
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
      evaluation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'application_course_evaluations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      rank_position: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      final_index_snapshot: { type: Sequelize.DECIMAL(12, 4), allowNull: false },
      tie_break_snapshot: { type: Sequelize.JSON, allowNull: true },
      eligibility_snapshot: { type: Sequelize.STRING(60), allowNull: false },
      category_claim_snapshot: { type: Sequelize.JSON, allowNull: true },
      is_tie: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      tie_group_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      entry_status: {
        type: Sequelize.ENUM('ACTIVE', 'PROVISIONAL', 'WITHHELD'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex(
      'rank_list_entries',
      ['rank_list_id', 'application_id'],
      { unique: true, name: 'uq_rank_list_entry_app' },
    );
    await queryInterface.addIndex(
      'rank_list_entries',
      ['rank_list_id', 'rank_position'],
      { name: 'idx_rank_list_entries_rank' },
    );

    // 8. rank_list_exclusions
    await queryInterface.createTable('rank_list_exclusions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      batch_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_batches', key: 'id' },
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
      course_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'courses', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      reason_code: { type: Sequelize.STRING(60), allowNull: false },
      reason_message: { type: Sequelize.STRING(500), allowNull: false },
      source_status: { type: Sequelize.STRING(60), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 9. rank_list_publications
    await queryInterface.createTable('rank_list_publications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      batch_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_batches', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      publication_reference: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      publication_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      channel: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'PORTAL_OFFICIAL' },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      published_at: { type: Sequelize.DATE, allowNull: false },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
    });

    // 10. rank_list_adjustment_requests (corrections — never edit published entries directly)
    await queryInterface.createTable('rank_list_adjustment_requests', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      rank_list_entry_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_list_entries', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      request_type: { type: Sequelize.STRING(60), allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: false },
      supporting_reference: { type: Sequelize.STRING(200), allowNull: true },
      status: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      requested_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      reviewed_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      reviewed_at: { type: Sequelize.DATE, allowNull: true },
      decision_note: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // 11. rank_list_status_history
    await queryInterface.createTable('rank_list_status_history', {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      rank_list_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'rank_lists', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      from_status: { type: Sequelize.STRING(60), allowNull: true },
      to_status: { type: Sequelize.STRING(60), allowNull: false },
      actor_user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      changed_at: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('rank_list_status_history');
    await queryInterface.dropTable('rank_list_adjustment_requests');
    await queryInterface.dropTable('rank_list_publications');
    await queryInterface.dropTable('rank_list_exclusions');
    await queryInterface.dropTable('rank_list_entries');
    await queryInterface.dropTable('rank_lists');
    await queryInterface.dropTable('rank_list_batches');
    await queryInterface.dropTable('rank_list_tie_break_rules');
    await queryInterface.dropTable('rank_list_policy_categories');
    await queryInterface.dropTable('rank_list_policy_versions');
    await queryInterface.dropTable('rank_list_policy_sets');
  },
};
