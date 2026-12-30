'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    // 1. education_boards
    await queryInterface.createTable('education_boards', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      board_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      board_name: { type: Sequelize.STRING(200), allowNull: false },
      board_type: { type: Sequelize.ENUM('STATE', 'CENTRAL', 'NATIONAL_OPEN', 'INTERNATIONAL', 'OTHER'), allowNull: false, defaultValue: 'STATE' },
      country: { type: Sequelize.STRING(100), allowNull: false, defaultValue: 'India' },
      region: { type: Sequelize.STRING(100), allowNull: true },
      official_website: { type: Sequelize.STRING(255), allowNull: true },
      recognition_status: { type: Sequelize.ENUM('PENDING_VERIFICATION', 'RECOGNISED', 'EQUIVALENCY_REQUIRED', 'NOT_RECOGNISED'), allowNull: false, defaultValue: 'PENDING_VERIFICATION' },
      is_recognised_for_admission: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      maximum_subject_count: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 6 },
      status: { type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'INACTIVE', 'UNDER_REVIEW'), allowNull: false, defaultValue: 'DRAFT' },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('education_boards', ['status', 'is_recognised_for_admission'], { name: 'idx_boards_status_recognised' });

    // 2. examination_schemes
    await queryInterface.createTable('examination_schemes', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      education_board_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'education_boards', key: 'id' }, onDelete: 'RESTRICT' },
      scheme_code: { type: Sequelize.STRING(60), allowNull: false },
      scheme_name: { type: Sequelize.STRING(200), allowNull: false },
      examination_type: { type: Sequelize.STRING(120), allowNull: false },
      exam_year_from: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false },
      exam_year_to: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      effective_from: { type: Sequelize.DATEONLY, allowNull: false },
      effective_to: { type: Sequelize.DATEONLY, allowNull: true },
      status: { type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'RETIRED'), allowNull: false, defaultValue: 'DRAFT' },
      approval_status: { type: Sequelize.ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'), allowNull: false, defaultValue: 'DRAFT' },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('examination_schemes', {
      fields: ['scheme_code', 'version_number'],
      type: 'unique',
      name: 'uq_exam_schemes_code_version',
    });
    await queryInterface.addIndex('examination_schemes', ['education_board_id', 'status', 'approval_status'], {
      name: 'idx_exam_schemes_board_active',
    });

    // 3. academic_streams
    await queryInterface.createTable('academic_streams', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      stream_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      stream_name: { type: Sequelize.STRING(120), allowNull: false },
      broad_group: { type: Sequelize.STRING(80), allowNull: true },
      description: { type: Sequelize.STRING(500), allowNull: true },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 4. board_streams
    await queryInterface.createTable('board_streams', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      examination_scheme_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'examination_schemes', key: 'id' }, onDelete: 'RESTRICT' },
      academic_stream_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'academic_streams', key: 'id' }, onDelete: 'RESTRICT' },
      board_stream_code: { type: Sequelize.STRING(50), allowNull: true },
      board_stream_name: { type: Sequelize.STRING(150), allowNull: true },
      status: { type: Sequelize.ENUM('ACTIVE', 'INACTIVE'), allowNull: false, defaultValue: 'ACTIVE' },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('board_streams', {
      fields: ['examination_scheme_id', 'academic_stream_id'],
      type: 'unique',
      name: 'uq_board_streams_scheme_stream',
    });

    // 5. academic_subjects
    await queryInterface.createTable('academic_subjects', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      subject_code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      subject_name: { type: Sequelize.STRING(150), allowNull: false },
      subject_category: { type: Sequelize.ENUM('LANGUAGE', 'SCIENCE', 'COMMERCE', 'HUMANITIES', 'VOCATIONAL', 'OTHER'), allowNull: false },
      is_language: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      language_type: { type: Sequelize.ENUM('ENGLISH', 'FIRST_LANGUAGE', 'SECOND_LANGUAGE', 'ADDITIONAL_LANGUAGE', 'OTHER_LANGUAGE'), allowNull: true },
      description: { type: Sequelize.STRING(500), allowNull: true },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('academic_subjects', ['subject_category', 'is_language'], { name: 'idx_subjects_category_lang' });

    // 6. board_stream_subjects
    await queryInterface.createTable('board_stream_subjects', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      board_stream_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'board_streams', key: 'id' }, onDelete: 'RESTRICT' },
      academic_subject_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'academic_subjects', key: 'id' }, onDelete: 'RESTRICT' },
      board_subject_code: { type: Sequelize.STRING(50), allowNull: false },
      board_subject_name: { type: Sequelize.STRING(180), allowNull: false },
      subject_type: { type: Sequelize.ENUM('COMPULSORY', 'ELECTIVE', 'OPTIONAL', 'VOCATIONAL', 'LANGUAGE', 'ADDITIONAL', 'PRACTICAL_ONLY', 'OTHER'), allowNull: false, defaultValue: 'ELECTIVE' },
      is_language_override: { type: Sequelize.BOOLEAN, allowNull: true },
      language_type_override: { type: Sequelize.ENUM('ENGLISH', 'FIRST_LANGUAGE', 'SECOND_LANGUAGE', 'ADDITIONAL_LANGUAGE', 'OTHER_LANGUAGE'), allowNull: true },
      marks_structure_type: { type: Sequelize.ENUM('TOTAL_ONLY', 'THEORY_PRACTICAL', 'THEORY_PRACTICAL_INTERNAL'), allowNull: false, defaultValue: 'TOTAL_ONLY' },
      theory_max_marks: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      practical_max_marks: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      internal_max_marks: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      other_component_max_marks: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      total_max_marks: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      is_compulsory: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_optional: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_vocational: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM('ACTIVE', 'INACTIVE'), allowNull: false, defaultValue: 'ACTIVE' },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('board_stream_subjects', {
      fields: ['board_stream_id', 'academic_subject_id'],
      type: 'unique',
      name: 'uq_board_stream_subjects_mapping',
    });

    // 7. subject_combination_rules
    await queryInterface.createTable('subject_combination_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      board_stream_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'board_streams', key: 'id' }, onDelete: 'RESTRICT' },
      rule_code: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      rule_name: { type: Sequelize.STRING(180), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      min_subject_count: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },
      max_subject_count: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 6 },
      requires_separate_application: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      effective_exam_year_from: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true },
      effective_exam_year_to: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true },
      status: { type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'RETIRED'), allowNull: false, defaultValue: 'DRAFT' },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 8. subject_combination_rule_items
    await queryInterface.createTable('subject_combination_rule_items', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      subject_combination_rule_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'subject_combination_rules', key: 'id' }, onDelete: 'CASCADE' },
      academic_subject_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'academic_subjects', key: 'id' }, onDelete: 'RESTRICT' },
      subject_group_code: { type: Sequelize.STRING(60), allowNull: true },
      requirement_type: { type: Sequelize.ENUM('REQUIRED', 'ONE_OF_GROUP', 'EXCLUDED', 'OPTIONAL'), allowNull: false },
      min_count: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },
      max_count: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 9. grade_conversion_rules
    await queryInterface.createTable('grade_conversion_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      examination_scheme_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'examination_schemes', key: 'id' }, onDelete: 'RESTRICT' },
      grade_code: { type: Sequelize.STRING(30), allowNull: false },
      minimum_grade_point: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      maximum_grade_point: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      conversion_type: { type: Sequelize.ENUM('PERCENTAGE', 'FIXED_MARK', 'MANUAL_REVIEW'), allowNull: false, defaultValue: 'PERCENTAGE' },
      converted_value: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
      effective_exam_year_from: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true },
      effective_exam_year_to: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      approval_status: { type: Sequelize.ENUM('DRAFT', 'APPROVED', 'REJECTED'), allowNull: false, defaultValue: 'DRAFT' },
      status: { type: Sequelize.ENUM('ACTIVE', 'INACTIVE'), allowNull: false, defaultValue: 'ACTIVE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('grade_conversion_rules', ['examination_scheme_id', 'grade_code'], { name: 'idx_grade_conv_scheme_code' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('grade_conversion_rules');
    await queryInterface.dropTable('subject_combination_rule_items');
    await queryInterface.dropTable('subject_combination_rules');
    await queryInterface.dropTable('board_stream_subjects');
    await queryInterface.dropTable('academic_subjects');
    await queryInterface.dropTable('board_streams');
    await queryInterface.dropTable('academic_streams');
    await queryInterface.dropTable('examination_schemes');
    await queryInterface.dropTable('education_boards');
  },
};
