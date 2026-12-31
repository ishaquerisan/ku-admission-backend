'use strict';

const crypto = require('crypto');

/**
 * Adds 2 default Sports Quota (SPORTS, ADDITIONAL) seats to all existing current
 * seat matrices that do not already have a SPORTS / ADD_SPORTS detail row.
 * Admin can freely edit this seat count per course in the Seat Matrix workspace.
 */
module.exports = {
  async up(queryInterface) {
    const [sportsCats] = await queryInterface.sequelize.query(
      `SELECT id FROM reservation_categories WHERE UPPER(code) = 'SPORTS' LIMIT 1`,
    );
    let sportsCatId = sportsCats[0]?.id;
    if (!sportsCatId) {
      const [openCats] = await queryInterface.sequelize.query(
        `SELECT id FROM reservation_categories WHERE UPPER(code) = 'OPEN' LIMIT 1`,
      );
      sportsCatId = openCats[0]?.id;
    }
    if (!sportsCatId) return;

    const [matrices] = await queryInterface.sequelize.query(
      `
      SELECT sm.id, sm.sanctioned_intake AS sanctionedIntake
      FROM seat_matrices sm
      WHERE sm.is_current = 1
        AND NOT EXISTS (
          SELECT 1
          FROM seat_matrix_details smd
          WHERE smd.seat_matrix_id = sm.id
            AND UPPER(smd.pool_code) IN ('SPORTS', 'ADD_SPORTS')
        )
      `,
    );

    if (!matrices || matrices.length === 0) return;

    const now = new Date();
    for (const m of matrices) {
      const [seqRows] = await queryInterface.sequelize.query(
        `SELECT COALESCE(MAX(allocation_sequence), 0) AS maxSeq FROM seat_matrix_details WHERE seat_matrix_id = :id`,
        { replacements: { id: m.id } },
      );
      const nextSeq = Number(seqRows[0]?.maxSeq || 0) + 1;

      await queryInterface.sequelize.query(
        `
        INSERT INTO seat_matrix_details (
          public_id,
          seat_matrix_id,
          pool_code,
          pool_name,
          reservation_category_id,
          reservation_subcategory_id,
          seat_type,
          calculation_base,
          percentage_applied,
          unrounded_value,
          allocated_seat_count,
          rounding_adjustment,
          allocation_sequence,
          policy_rule_reference,
          explanation,
          created_at,
          updated_at
        ) VALUES (
          :publicId,
          :seatMatrixId,
          'SPORTS',
          'Sports Quota',
          :categoryId,
          NULL,
          'ADDITIONAL',
          :sanctionedIntake,
          NULL,
          '2',
          2,
          '0',
          :seq,
          'DEFAULT_SPORTS_QUOTA',
          'Default 2 Sports Quota additional seats per course (editable by Admin)',
          :now,
          :now
        )
        `,
        {
          replacements: {
            publicId: crypto.randomUUID(),
            seatMatrixId: m.id,
            categoryId: sportsCatId,
            sanctionedIntake: String(m.sanctionedIntake || 0),
            seq: nextSeq,
            now,
          },
        },
      );

      await queryInterface.sequelize.query(
        `
        UPDATE seat_matrices
        SET additional_seat_total = additional_seat_total + 2,
            grand_total = grand_total + 2,
            updated_at = :now
        WHERE id = :id
        `,
        { replacements: { id: m.id, now } },
      );
    }
  },

  async down() {
    // Non-destructive backfill
  },
};
