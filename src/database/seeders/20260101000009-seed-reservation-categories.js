'use strict';

const crypto = require('crypto');

const MAIN_CATEGORIES = [
  {
    code: 'OPEN',
    name: 'Open Merit',
    rank_list_name: 'General rank list',
    display_order: 1,
  },
  {
    code: 'SEBC',
    name: 'Socially and Educationally Backward Classes',
    rank_list_name: 'SEBC category rank list',
    display_order: 2,
  },
  {
    code: 'SC',
    name: 'Scheduled Caste',
    rank_list_name: 'SC rank list',
    display_order: 3,
  },
  {
    code: 'ST',
    name: 'Scheduled Tribe',
    rank_list_name: 'ST rank list',
    display_order: 4,
  },
  {
    code: 'EWS',
    name: 'Economically Weaker Sections',
    rank_list_name: 'EWS rank list',
    display_order: 5,
  },
];

const SEBC_SUBCATEGORIES = [
  { code: 'ETB', name: 'Ezhava / Thiyya / Billava', display_order: 1 },
  { code: 'MU', name: 'Muslim', display_order: 2 },
  { code: 'LC', name: 'Latin Catholic', display_order: 3 },
  { code: 'OBX', name: 'Other Backward Christian', display_order: 4 },
  { code: 'OBH', name: 'Other Backward Hindu', display_order: 5 },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const sequelize = queryInterface.sequelize;

    for (const cat of MAIN_CATEGORIES) {
      const [existing] = await sequelize.query(
        'SELECT id FROM reservation_categories WHERE code = :code LIMIT 1',
        { replacements: { code: cat.code } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('reservation_categories', [
          {
            public_id: crypto.randomUUID(),
            code: cat.code,
            name: cat.name,
            rank_list_name: cat.rank_list_name,
            parent_id: null,
            display_order: cat.display_order,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    const [sebcRows] = await sequelize.query(
      'SELECT id FROM reservation_categories WHERE code = :code LIMIT 1',
      { replacements: { code: 'SEBC' } },
    );
    if (sebcRows.length > 0) {
      const sebcId = sebcRows[0].id;
      for (const sub of SEBC_SUBCATEGORIES) {
        const [existing] = await sequelize.query(
          'SELECT id FROM reservation_categories WHERE code = :code LIMIT 1',
          { replacements: { code: sub.code } },
        );
        if (existing.length === 0) {
          await queryInterface.bulkInsert('reservation_categories', [
            {
              public_id: crypto.randomUUID(),
              code: sub.code,
              name: sub.name,
              rank_list_name: 'SEBC category rank list',
              parent_id: sebcId,
              display_order: sub.display_order,
              is_active: true,
              created_at: now,
              updated_at: now,
            },
          ]);
        }
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('reservation_categories', {
      code: SEBC_SUBCATEGORIES.map((s) => s.code),
    });
    await queryInterface.bulkDelete('reservation_categories', {
      code: MAIN_CATEGORIES.map((c) => c.code),
    });
  },
};
