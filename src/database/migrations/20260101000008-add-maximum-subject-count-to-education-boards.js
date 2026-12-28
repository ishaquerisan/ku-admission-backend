'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDesc = await queryInterface.describeTable('education_boards');
    if (!tableDesc.maximum_subject_count) {
      await queryInterface.addColumn('education_boards', 'maximum_subject_count', {
        type: Sequelize.TINYINT.UNSIGNED,
        allowNull: false,
        defaultValue: 6,
      });
    }
  },

  async down(queryInterface) {
    const tableDesc = await queryInterface.describeTable('education_boards');
    if (tableDesc.maximum_subject_count) {
      await queryInterface.removeColumn('education_boards', 'maximum_subject_count');
    }
  },
};
