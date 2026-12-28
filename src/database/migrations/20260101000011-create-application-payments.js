'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    await queryInterface.createTable(
      'application_payments',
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
        student_user_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
        },
        gateway_provider: {
          type: Sequelize.STRING(40),
          allowNull: false,
          defaultValue: 'SBI_EPAY',
        },
        gateway_mode: {
          type: Sequelize.ENUM('DUMMY', 'SANDBOX', 'LIVE'),
          allowNull: false,
          defaultValue: 'DUMMY',
        },
        merchant_order_no: {
          type: Sequelize.STRING(80),
          allowNull: false,
          unique: true,
        },
        bank_reference_no: {
          type: Sequelize.STRING(80),
          allowNull: true,
        },
        payment_method: {
          type: Sequelize.ENUM('UPI', 'NET_BANKING', 'DEBIT_CARD', 'CREDIT_CARD'),
          allowNull: false,
        },
        payment_channel_detail: {
          type: Sequelize.STRING(120),
          allowNull: true,
        },
        fee_category: {
          type: Sequelize.STRING(40),
          allowNull: false,
          defaultValue: 'GENERAL',
        },
        amount_inr: {
          type: Sequelize.DECIMAL(10, 2),
          allowNull: false,
        },
        currency: {
          type: Sequelize.STRING(8),
          allowNull: false,
          defaultValue: 'INR',
        },
        status: {
          type: Sequelize.ENUM('INITIATED', 'SUCCESS', 'FAILED', 'REFUNDED'),
          allowNull: false,
          defaultValue: 'INITIATED',
        },
        gateway_status_code: {
          type: Sequelize.STRING(40),
          allowNull: true,
        },
        gateway_status_message: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        receipt_number: {
          type: Sequelize.STRING(80),
          allowNull: true,
          unique: true,
        },
        paid_at: {
          type: Sequelize.DATE,
          allowNull: true,
        },
        gateway_payload: {
          type: Sequelize.JSON,
          allowNull: true,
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

    await queryInterface.addIndex('application_payments', ['application_id'], {
      name: 'idx_application_payments_application_id',
    });
    await queryInterface.addIndex('application_payments', ['status'], {
      name: 'idx_application_payments_status',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('application_payments');
  },
};
