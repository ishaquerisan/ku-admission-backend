'use strict';

/**
 * Allows direct Admin <-> Section Staff messages in college_section_conversations
 * by making college_id nullable and adding recipient_user_id (FK -> users.id).
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('college_section_conversations', 'college_id', {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
    });

    const tableDesc = await queryInterface.describeTable('college_section_conversations');
    if (!tableDesc.recipient_user_id) {
      await queryInterface.addColumn('college_section_conversations', 'recipient_user_id', {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      });
    }
  },

  async down(queryInterface) {
    const tableDesc = await queryInterface.describeTable('college_section_conversations');
    if (tableDesc.recipient_user_id) {
      await queryInterface.removeColumn('college_section_conversations', 'recipient_user_id');
    }
  },
};
