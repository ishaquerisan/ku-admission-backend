'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    // 1. admission_types (UG, PG, BED, PG_DEPT, future streams)
    await queryInterface.createTable('admission_types', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      display_order: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      enabled_modules: { type: Sequelize.JSON, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_system_defined: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 2. programme_structures (FYUGP, CBCSS, SEMESTER, DIPLOMA, INTEGRATED, CERTIFICATE)
    await queryInterface.createTable('programme_structures', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      duration_value: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 4 },
      duration_unit: { type: Sequelize.ENUM('YEARS', 'SEMESTERS', 'MONTHS'), allowNull: false, defaultValue: 'YEARS' },
      level_or_award: { type: Sequelize.STRING(120), allowNull: true },
      metadata: { type: Sequelize.JSON, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 3. admission_type_programme_structures (many-to-many)
    await queryInterface.createTable('admission_type_programme_structures', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onDelete: 'CASCADE',
      },
      programme_structure_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'programme_structures', key: 'id' },
        onDelete: 'CASCADE',
      },
      is_default: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex(
      'admission_type_programme_structures',
      ['admission_type_id', 'programme_structure_id'],
      { unique: true, name: 'uq_adm_type_prog_struct' },
    );

    // 4. admission_cycles (admission_type + academic_year + lifecycle)
    await queryInterface.createTable('admission_cycles', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onDelete: 'RESTRICT',
      },
      academic_year_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'academic_years', key: 'id' },
        onDelete: 'RESTRICT',
      },
      code: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(180), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      status: {
        type: Sequelize.ENUM('DRAFT', 'CONFIGURED', 'OPEN', 'CLOSED', 'PROCESSING', 'COMPLETED', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      application_starts_at: { type: Sequelize.DATE, allowNull: true },
      application_ends_at: { type: Sequelize.DATE, allowNull: true },
      configuration_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('admission_cycles', ['admission_type_id', 'academic_year_id'], {
      name: 'idx_adm_cycle_type_year',
    });

    // 5. user_admission_type_assignments (stream-scoped RBAC)
    await queryInterface.createTable('user_admission_type_assignments', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onDelete: 'CASCADE',
      },
      can_manage: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      assigned_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      assigned_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex(
      'user_admission_type_assignments',
      ['user_id', 'admission_type_id'],
      { unique: true, name: 'uq_user_adm_type_assign' },
    );

    // 6. qualification_types (Common Level 3 extension: Plus Two, UG Degree, Diploma, PG Degree, Equivalent)
    await queryInterface.createTable('qualification_types', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      level: { type: Sequelize.ENUM('HIGHER_SECONDARY', 'UNDERGRADUATE', 'DIPLOMA', 'POSTGRADUATE', 'OTHER'), allowNull: false },
      result_format: {
        type: Sequelize.ENUM('SUBJECT_WISE', 'SEMESTER_WISE', 'YEAR_WISE', 'CONSOLIDATED', 'CGPA'),
        allowNull: false,
        defaultValue: 'SUBJECT_WISE',
      },
      description: { type: Sequelize.TEXT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 7. admission_type_qualifications (stream-specific qualification applicability)
    await queryInterface.createTable('admission_type_qualifications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onDelete: 'CASCADE',
      },
      qualification_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'qualification_types', key: 'id' },
        onDelete: 'CASCADE',
      },
      is_mandatory: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      display_order: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex(
      'admission_type_qualifications',
      ['admission_type_id', 'qualification_type_id'],
      { unique: true, name: 'uq_adm_type_qual_type' },
    );

    // 8. stream_form_configurations (Level 4 declarative form config per admission type / cycle)
    await queryInterface.createTable('stream_form_configurations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onDelete: 'RESTRICT',
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'admission_cycles', key: 'id' },
        onDelete: 'SET NULL',
      },
      name: { type: Sequelize.STRING(180), allowNull: false },
      version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      status: { type: Sequelize.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'), allowNull: false, defaultValue: 'DRAFT' },
      sections_json: { type: Sequelize.JSON, allowNull: false },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 9. stream_ranking_policies (Layer C global ranking/index-generation policy per stream/cycle)
    await queryInterface.createTable('stream_ranking_policies', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
        onDelete: 'RESTRICT',
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'admission_cycles', key: 'id' },
        onDelete: 'SET NULL',
      },
      policy_code: { type: Sequelize.STRING(60), allowNull: false },
      name: { type: Sequelize.STRING(180), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      status: {
        type: Sequelize.ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'PUBLISHED', 'SUPERSEDED', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      ranking_score_source: {
        type: Sequelize.ENUM('FINAL_INDEX_MARK', 'BASE_INDEX_MARK', 'AGGREGATE_PERCENTAGE', 'CGPA_CONVERTED', 'ENTRANCE_COMBINED'),
        allowNull: false,
        defaultValue: 'FINAL_INDEX_MARK',
      },
      ranking_grouping: {
        type: Sequelize.ENUM('COURSE_WISE', 'COLLEGE_COURSE_WISE', 'DEPARTMENT_WISE', 'SUBJECT_WISE'),
        allowNull: false,
        defaultValue: 'COLLEGE_COURSE_WISE',
      },
      apply_weightage: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      apply_attempt_deduction: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      precision_scale: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 4 },
      rounding_mode: { type: Sequelize.ENUM('NONE', 'HALF_UP', 'HALF_EVEN'), allowNull: false, defaultValue: 'HALF_UP' },
      tie_break_sequence: { type: Sequelize.JSON, allowNull: true },
      policy_config: { type: Sequelize.JSON, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      published_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 10. Additive nullable scope FKs on existing Level 2/4/5 tables
    const addScopeCols = async (tableName, includeProgStruct = false) => {
      const desc = await queryInterface.describeTable(tableName);
      if (!desc.admission_type_id) {
        await queryInterface.addColumn(tableName, 'admission_type_id', {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: true,
          references: { model: 'admission_types', key: 'id' },
          onDelete: 'RESTRICT',
        });
      }
      if (!desc.admission_cycle_id) {
        await queryInterface.addColumn(tableName, 'admission_cycle_id', {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: true,
          references: { model: 'admission_cycles', key: 'id' },
          onDelete: 'SET NULL',
        });
      }
      if (includeProgStruct && !desc.programme_structure_id) {
        await queryInterface.addColumn(tableName, 'programme_structure_id', {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: true,
          references: { model: 'programme_structures', key: 'id' },
          onDelete: 'SET NULL',
        });
      }
    };

    await addScopeCols('college_course_offerings', true);
    await addScopeCols('applications', false);
    await addScopeCols('course_eligibility_rules', false);
    await addScopeCols('course_index_rules', false);
    await addScopeCols('application_course_evaluations', false);
  },

  async down(queryInterface) {
    const removeScopeCols = async (tableName, includeProgStruct = false) => {
      const desc = await queryInterface.describeTable(tableName);
      if (includeProgStruct && desc.programme_structure_id) {
        await queryInterface.removeColumn(tableName, 'programme_structure_id');
      }
      if (desc.admission_cycle_id) {
        await queryInterface.removeColumn(tableName, 'admission_cycle_id');
      }
      if (desc.admission_type_id) {
        await queryInterface.removeColumn(tableName, 'admission_type_id');
      }
    };

    await removeScopeCols('application_course_evaluations', false);
    await removeScopeCols('course_index_rules', false);
    await removeScopeCols('course_eligibility_rules', false);
    await removeScopeCols('applications', false);
    await removeScopeCols('college_course_offerings', true);

    await queryInterface.dropTable('stream_ranking_policies');
    await queryInterface.dropTable('stream_form_configurations');
    await queryInterface.dropTable('admission_type_qualifications');
    await queryInterface.dropTable('qualification_types');
    await queryInterface.dropTable('user_admission_type_assignments');
    await queryInterface.dropTable('admission_cycles');
    await queryInterface.dropTable('admission_type_programme_structures');
    await queryInterface.dropTable('programme_structures');
    await queryInterface.dropTable('admission_types');
  },
};
