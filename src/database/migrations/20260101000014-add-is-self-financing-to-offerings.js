'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDesc = await queryInterface.describeTable('college_course_offerings');
    if (!tableDesc.is_self_financing) {
      await queryInterface.addColumn('college_course_offerings', 'is_self_financing', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      });
    }
  },

  async down(queryInterface) {
    const tableDesc = await queryInterface.describeTable('college_course_offerings');
    if (tableDesc.is_self_financing) {
      await queryInterface.removeColumn('college_course_offerings', 'is_self_financing');
    }
  },
};
