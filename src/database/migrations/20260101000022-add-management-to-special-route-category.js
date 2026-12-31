'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('special_admission_routes', 'route_category', {
      type: Sequelize.ENUM(
        'COMMUNITY_MINORITY',
        'MANAGEMENT',
        'SPORTS',
        'DISABILITY',
        'EX_SERVICE',
        'ISLAND_REMOTE',
        'LINGUISTIC',
        'OTHER_PROSPECTUS',
      ),
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('special_admission_routes', 'route_category', {
      type: Sequelize.ENUM(
        'COMMUNITY_MINORITY',
        'SPORTS',
        'DISABILITY',
        'EX_SERVICE',
        'ISLAND_REMOTE',
        'LINGUISTIC',
        'OTHER_PROSPECTUS',
      ),
      allowNull: false,
    });
  },
};
