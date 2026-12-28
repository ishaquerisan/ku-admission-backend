'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    await queryInterface.createTable('course_index_rules', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      course_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
        onDelete: 'RESTRICT',
      },
      board_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'education_boards', key: 'id' },
        onDelete: 'RESTRICT',
      },
      qualification_name: { type: Sequelize.STRING(150), allowNull: true },
      rule_name: { type: Sequelize.STRING(180), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      status: {
        type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'INACTIVE'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      precision_scale: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 4 },
      rounding_mode: {
        type: Sequelize.ENUM('NONE', 'HALF_UP', 'HALF_EVEN'),
        allowNull: false,
        defaultValue: 'HALF_UP',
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
      'course_index_rules',
      ['course_id', 'status'],
      { name: 'idx_course_index_rule_course_status' },
    );

    await queryInterface.createTable('course_index_components', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      index_rule_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'course_index_rules', key: 'id' },
        onDelete: 'CASCADE',
      },
      component_type: {
        type: Sequelize.ENUM(
          'QUALIFYING_TOTAL',
          'NORMALIZED_TOTAL',
          'SUBJECT_MARK_ADDITION',
          'SUBJECT_PERCENTAGE_ADDITION',
          'SUBJECT_MULTIPLIER',
          'WEIGHTAGE_BONUS',
          'ATTEMPT_DEDUCTION',
          'CUSTOM_COMPONENT',
        ),
        allowNull: false,
      },
      subject_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'academic_subjects', key: 'id' },
        onDelete: 'RESTRICT',
      },
      operation: {
        type: Sequelize.ENUM('SET_BASE', 'ADD', 'SUBTRACT'),
        allowNull: false,
        defaultValue: 'ADD',
      },
      multiplier: { type: Sequelize.DECIMAL(8, 4), allowNull: true },
      percentage: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
      fixed_value: { type: Sequelize.DECIMAL(10, 4), allowNull: true },
      sequence: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      configuration: { type: Sequelize.JSON, allowNull: true },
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
      'course_index_components',
      ['index_rule_id', 'sequence'],
      { name: 'idx_course_index_comp_rule_seq' },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('course_index_components');
    await queryInterface.dropTable('course_index_rules');
  },
};
