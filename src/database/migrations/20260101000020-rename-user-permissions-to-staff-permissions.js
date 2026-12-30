'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.renameTable('user_permissions', 'staff_permissions');
  },

  async down(queryInterface) {
    await queryInterface.renameTable('staff_permissions', 'user_permissions');
  },
};
