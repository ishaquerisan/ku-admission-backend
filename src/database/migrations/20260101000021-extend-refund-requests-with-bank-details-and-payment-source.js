'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Allow refunds against Application Fee / Correction Fee (not only Level 9 University Fee)
    await queryInterface.changeColumn('admission_refund_requests', 'payment_transaction_id', {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
    });
    await queryInterface.changeColumn('admission_refund_requests', 'admission_confirmation_id', {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
    });

    const table = await queryInterface.describeTable('admission_refund_requests');

    if (!table.payment_source_type) {
      await queryInterface.addColumn('admission_refund_requests', 'payment_source_type', {
        type: Sequelize.STRING(40),
        allowNull: false,
        defaultValue: 'UNIVERSITY_ADMISSION_FEE',
      });
    }
    if (!table.application_payment_id) {
      await queryInterface.addColumn('admission_refund_requests', 'application_payment_id', {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'application_payments', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      });
    }
    if (!table.payment_label) {
      await queryInterface.addColumn('admission_refund_requests', 'payment_label', {
        type: Sequelize.STRING(180),
        allowNull: true,
      });
    }
    if (!table.bank_account_holder) {
      await queryInterface.addColumn('admission_refund_requests', 'bank_account_holder', {
        type: Sequelize.STRING(150),
        allowNull: true,
      });
    }
    if (!table.bank_name) {
      await queryInterface.addColumn('admission_refund_requests', 'bank_name', {
        type: Sequelize.STRING(150),
        allowNull: true,
      });
    }
    if (!table.bank_account_number) {
      await queryInterface.addColumn('admission_refund_requests', 'bank_account_number', {
        type: Sequelize.STRING(60),
        allowNull: true,
      });
    }
    if (!table.bank_ifsc_code) {
      await queryInterface.addColumn('admission_refund_requests', 'bank_ifsc_code', {
        type: Sequelize.STRING(20),
        allowNull: true,
      });
    }
    if (!table.bank_branch) {
      await queryInterface.addColumn('admission_refund_requests', 'bank_branch', {
        type: Sequelize.STRING(150),
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    const cols = [
      'bank_branch',
      'bank_ifsc_code',
      'bank_account_number',
      'bank_name',
      'bank_account_holder',
      'payment_label',
      'application_payment_id',
      'payment_source_type',
    ];
    for (const col of cols) {
      await queryInterface.removeColumn('admission_refund_requests', col);
    }
  },
};
