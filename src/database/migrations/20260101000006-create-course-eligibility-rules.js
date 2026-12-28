'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    await queryInterface.createTable('course_eligibility_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      course_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
        onDelete: 'RESTRICT',
      },
      rule_name: { type: Sequelize.STRING(180), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      status: {
        type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'INACTIVE'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      created_by: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
      },
      updated_by: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    }, opts);

    await queryInterface.addIndex(
      'course_eligibility_rules',
      ['course_id', 'version'],
      { unique: true, name: 'uq_course_elig_rule_course_ver' },
    );
    await queryInterface.addIndex(
      'course_eligibility_rules',
      ['status'],
      { name: 'idx_course_elig_rule_status' },
    );

    await queryInterface.createTable('course_eligibility_conditions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      eligibility_rule_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'course_eligibility_rules', key: 'id' },
        onDelete: 'CASCADE',
      },
      condition_group: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      condition_type: {
        type: Sequelize.ENUM(
          'QUALIFICATION',
          'BOARD',
          'STREAM',
          'SUBJECT_EXISTS',
          'SUBJECT_PASSED',
          'SUBJECT_MARK',
          'SUBJECT_PERCENTAGE',
          'TOTAL_MARK',
          'TOTAL_PERCENTAGE',
          'SUBJECT_COUNT',
          'SUBJECT_COMBINATION',
          'LANGUAGE',
          'CUSTOM',
        ),
        allowNull: false,
      },
      operator: {
        type: Sequelize.ENUM(
          'EQUALS',
          'NOT_EQUALS',
          'GREATER_THAN',
          'GREATER_THAN_OR_EQUAL',
          'LESS_THAN',
          'LESS_THAN_OR_EQUAL',
          'IN',
          'NOT_IN',
          'EXISTS',
        ),
        allowNull: false,
        defaultValue: 'EQUALS',
      },
      subject_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'academic_subjects', key: 'id' },
        onDelete: 'RESTRICT',
      },
      expected_value: { type: Sequelize.STRING(255), allowNull: true },
      logical_operator: {
        type: Sequelize.ENUM('AND'),
        allowNull: false,
        defaultValue: 'AND',
      },
      configuration: { type: Sequelize.JSON, allowNull: true },
      sequence: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      status: {
        type: Sequelize.ENUM('ACTIVE', 'INACTIVE'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    }, opts);

    await queryInterface.addIndex(
      'course_eligibility_conditions',
      ['eligibility_rule_id', 'condition_group', 'sequence'],
      { name: 'idx_course_elig_cond_rule_group_seq' },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('course_eligibility_conditions');
    await queryInterface.dropTable('course_eligibility_rules');
  },
};
