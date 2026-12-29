'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. student_transfers
    await queryInterface.createTable('student_transfers', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      transfer_reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      from_college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      from_course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'college_course_offerings', key: 'id' },
      },
      to_college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      to_course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'college_course_offerings', key: 'id' },
      },
      transfer_type: {
        type: Sequelize.ENUM('INTER_COLLEGE', 'INTRA_COLLEGE_COURSE_CHANGE', 'UNIVERSITY_DIRECTED'),
        allowNull: false,
        defaultValue: 'INTER_COLLEGE',
      },
      reason: { type: Sequelize.TEXT, allowNull: false },
      approval_reference: { type: Sequelize.STRING(120), allowNull: false },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      effective_date: { type: Sequelize.DATEONLY, allowNull: false },
      status: {
        type: Sequelize.ENUM('APPROVED', 'ACKNOWLEDGED_OUT', 'ACKNOWLEDGED_IN', 'COMPLETED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'APPROVED',
      },
      acknowledged_out_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      acknowledged_out_at: { type: Sequelize.DATE, allowNull: true },
      acknowledged_in_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      acknowledged_in_at: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('student_transfers', ['from_college_id', 'admission_cycle_id'], {
      name: 'idx_transfers_from_college_cycle',
    });
    await queryInterface.addIndex('student_transfers', ['to_college_id', 'admission_cycle_id'], {
      name: 'idx_transfers_to_college_cycle',
    });

    // 2. transfer_certificates
    await queryInterface.createTable('transfer_certificates', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      tc_number: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_confirmations', key: 'id' },
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'college_course_offerings', key: 'id' },
      },
      issue_date: { type: Sequelize.DATEONLY, allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: false },
      template_version: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'KU-TC-V1' },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      supersedes_tc_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      status: {
        type: Sequelize.ENUM('ISSUED', 'REISSUED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'ISSUED',
      },
      issued_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      student_snapshot_json: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('transfer_certificates', ['college_id', 'admission_cycle_id'], {
      name: 'idx_tc_college_cycle',
    });
    await queryInterface.addIndex('transfer_certificates', ['admission_confirmation_id', 'is_active'], {
      name: 'idx_tc_confirmation_active',
    });

    // 3. spot_admission_sessions
    await queryInterface.createTable('spot_admission_sessions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      session_code: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'college_course_offerings', key: 'id' },
      },
      title: { type: Sequelize.STRING(220), allowNull: false },
      approval_order_reference: { type: Sequelize.STRING(120), allowNull: false },
      allowed_pool_codes_json: { type: Sequelize.JSON, allowNull: true },
      starts_at: { type: Sequelize.DATE, allowNull: false },
      ends_at: { type: Sequelize.DATE, allowNull: false },
      allow_only_published_rank_candidates: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      status: {
        type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'CLOSED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('spot_admission_sessions', ['college_id', 'admission_cycle_id', 'status'], {
      name: 'idx_spot_sessions_college_cycle_status',
    });

    // 4. spot_admission_allocations
    await queryInterface.createTable('spot_admission_allocations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      allocation_reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      session_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'spot_admission_sessions', key: 'id' },
      },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      course_offering_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'college_course_offerings', key: 'id' },
      },
      application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
      },
      rank_list_entry_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'rank_list_entries', key: 'id' },
      },
      seat_matrix_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'seat_matrices', key: 'id' },
      },
      pool_code: { type: Sequelize.STRING(60), allowNull: false },
      category_code: { type: Sequelize.STRING(60), allowNull: false },
      seat_type: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'REGULAR' },
      vacancy_before: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      vacancy_after: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      admission_confirmation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'admission_confirmations', key: 'id' },
      },
      status: {
        type: Sequelize.ENUM('ALLOCATED', 'CONFIRMED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'ALLOCATED',
      },
      allocated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      allocated_at: { type: Sequelize.DATE, allowNull: false },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('spot_admission_allocations', ['college_id', 'course_offering_id', 'status'], {
      name: 'idx_spot_alloc_college_offering_status',
    });
    await queryInterface.addIndex('spot_admission_allocations', ['application_id', 'admission_cycle_id'], {
      name: 'idx_spot_alloc_application_cycle',
    });

    // 5. college_section_conversations
    await queryInterface.createTable('college_section_conversations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      conversation_code: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      admission_type_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_types', key: 'id' },
      },
      admission_cycle_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'admission_cycles', key: 'id' },
      },
      college_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'colleges', key: 'id' },
      },
      section_name: { type: Sequelize.STRING(120), allowNull: false },
      category: {
        type: Sequelize.ENUM(
          'APPLICATION_CORRECTION',
          'DOCUMENT_ISSUE',
          'DEFECT_ESCALATION',
          'SEAT_MATRIX_VACANCY',
          'TRANSFER',
          'SPOT_ADMISSION',
          'TECHNICAL_ISSUE',
          'GENERAL_ENQUIRY',
        ),
        allowNull: false,
        defaultValue: 'GENERAL_ENQUIRY',
      },
      priority: {
        type: Sequelize.ENUM('LOW', 'NORMAL', 'HIGH', 'URGENT'),
        allowNull: false,
        defaultValue: 'NORMAL',
      },
      subject: { type: Sequelize.STRING(255), allowNull: false },
      linked_application_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'applications', key: 'id' },
      },
      linked_defect_memo_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'defect_memos', key: 'id' },
      },
      linked_spot_session_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'spot_admission_sessions', key: 'id' },
      },
      status: {
        type: Sequelize.ENUM('OPEN', 'AWAITING_COLLEGE', 'AWAITING_SECTION', 'RESOLVED', 'CLOSED'),
        allowNull: false,
        defaultValue: 'AWAITING_SECTION',
      },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      last_message_at: { type: Sequelize.DATE, allowNull: false },
      unread_by_college: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      unread_by_section: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('college_section_conversations', ['college_id', 'admission_cycle_id', 'status'], {
      name: 'idx_conv_college_cycle_status',
    });

    // 6. college_section_messages
    await queryInterface.createTable('college_section_messages', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      conversation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'college_section_conversations', key: 'id' },
        onDelete: 'CASCADE',
      },
      sender_user_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      sender_side: {
        type: Sequelize.ENUM('COLLEGE', 'SECTION'),
        allowNull: false,
      },
      body: { type: Sequelize.TEXT, allowNull: false },
      is_internal_section_note: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      attachment_reference: { type: Sequelize.STRING(500), allowNull: true },
      sent_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('college_section_messages', ['conversation_id', 'sent_at'], {
      name: 'idx_msg_conversation_sent',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('college_section_messages');
    await queryInterface.dropTable('college_section_conversations');
    await queryInterface.dropTable('spot_admission_allocations');
    await queryInterface.dropTable('spot_admission_sessions');
    await queryInterface.dropTable('transfer_certificates');
    await queryInterface.dropTable('student_transfers');
  },
};
