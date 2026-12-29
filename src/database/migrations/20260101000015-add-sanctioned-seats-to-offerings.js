'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDesc = await queryInterface.describeTable('college_course_offerings');
    if (!tableDesc.sanctioned_seats) {
      await queryInterface.addColumn('college_course_offerings', 'sanctioned_seats', {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
      });
    }
  },

  async down(queryInterface) {
    const tableDesc = await queryInterface.describeTable('college_course_offerings');
    if (tableDesc.sanctioned_seats) {
      await queryInterface.removeColumn('college_course_offerings', 'sanctioned_seats');
    }
  },
};
