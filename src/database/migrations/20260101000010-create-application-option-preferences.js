'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    await queryInterface.createTable(
      'application_option_preferences',
      {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          autoIncrement: true,
          primaryKey: true,
        },
        public_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          unique: true,
        },
        application_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          references: {
            model: 'applications',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        college_course_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          references: {
            model: 'college_courses',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT',
        },
        priority_order: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal(
            'CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
          ),
        },
      },
      opts,
    );

    await queryInterface.addConstraint('application_option_preferences', {
      fields: ['application_id', 'college_course_id'],
      type: 'unique',
      name: 'uq_app_option_pref_app_college_course',
    });

    await queryInterface.addIndex(
      'application_option_preferences',
      ['application_id', 'priority_order'],
      { name: 'idx_app_option_pref_priority' },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('application_option_preferences');
  },
};
