'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    await queryInterface.createTable(
      'reservation_categories',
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
        code: {
          type: Sequelize.STRING(40),
          allowNull: false,
          unique: true,
        },
        name: {
          type: Sequelize.STRING(150),
          allowNull: false,
        },
        rank_list_name: {
          type: Sequelize.STRING(150),
          allowNull: true,
        },
        parent_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: true,
          references: {
            model: 'reservation_categories',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        display_order: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 0,
        },
        is_active: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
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

    await queryInterface.addIndex('reservation_categories', ['parent_id'], {
      name: 'idx_reservation_categories_parent_id',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('reservation_categories');
  },
};
