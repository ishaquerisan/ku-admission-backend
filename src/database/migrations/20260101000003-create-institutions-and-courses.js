'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const opts = { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

    // 1. university_profiles
    await queryInterface.createTable('university_profiles', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      university_name: { type: Sequelize.STRING(200), allowNull: false },
      short_name: { type: Sequelize.STRING(60), allowNull: false },
      university_code: { type: Sequelize.STRING(32), allowNull: false, unique: true },
      address_line_1: { type: Sequelize.STRING(255), allowNull: false },
      address_line_2: { type: Sequelize.STRING(255), allowNull: true },
      district: { type: Sequelize.STRING(100), allowNull: false },
      state: { type: Sequelize.STRING(100), allowNull: false },
      country: { type: Sequelize.STRING(100), allowNull: false, defaultValue: 'India' },
      pin_code: { type: Sequelize.STRING(16), allowNull: true },
      official_email: { type: Sequelize.STRING(191), allowNull: false },
      official_phone: { type: Sequelize.STRING(32), allowNull: false },
      website: { type: Sequelize.STRING(255), allowNull: true },
      logo_file_reference: { type: Sequelize.STRING(255), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 2. college_types
    await queryInterface.createTable('college_types', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      description: { type: Sequelize.STRING(500), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 3. management_types
    await queryInterface.createTable('management_types', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      description: { type: Sequelize.STRING(500), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 4. minority_types
    await queryInterface.createTable('minority_types', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      description: { type: Sequelize.STRING(500), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 5. colleges
    await queryInterface.createTable('colleges', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      college_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(220), allowNull: false },
      short_name: { type: Sequelize.STRING(80), allowNull: true },
      establishment_year: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true },
      college_type_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'college_types', key: 'id' }, onDelete: 'RESTRICT' },
      management_type_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'management_types', key: 'id' }, onDelete: 'RESTRICT' },
      minority_status: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      minority_type_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'minority_types', key: 'id' }, onDelete: 'RESTRICT' },
      managing_community: { type: Sequelize.STRING(150), allowNull: true },
      institution_category: { type: Sequelize.STRING(100), allowNull: true },
      address_line_1: { type: Sequelize.STRING(255), allowNull: false },
      address_line_2: { type: Sequelize.STRING(255), allowNull: true },
      locality: { type: Sequelize.STRING(120), allowNull: true },
      post_office: { type: Sequelize.STRING(120), allowNull: true },
      pin_code: { type: Sequelize.STRING(16), allowNull: false },
      district: { type: Sequelize.STRING(100), allowNull: false },
      taluk: { type: Sequelize.STRING(100), allowNull: true },
      state: { type: Sequelize.STRING(100), allowNull: false, defaultValue: 'Kerala' },
      country: { type: Sequelize.STRING(100), allowNull: false, defaultValue: 'India' },
      official_email: { type: Sequelize.STRING(191), allowNull: false },
      official_phone: { type: Sequelize.STRING(32), allowNull: false },
      website: { type: Sequelize.STRING(255), allowNull: true },
      principal_name: { type: Sequelize.STRING(150), allowNull: true },
      principal_contact: { type: Sequelize.STRING(120), allowNull: true },
      participates_in_cap: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      has_management_route: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      has_community_route: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'INACTIVE', 'SUSPENDED', 'ARCHIVED'), allowNull: false, defaultValue: 'DRAFT' },
      internal_remarks: { type: Sequelize.TEXT, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('colleges', ['district', 'status'], { name: 'idx_colleges_district_status' });
    await queryInterface.addIndex('colleges', ['college_type_id'], { name: 'idx_colleges_type' });

    // 6. college_admission_routes
    await queryInterface.createTable('college_admission_routes', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      college_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'colleges', key: 'id' }, onDelete: 'CASCADE' },
      route_code: { type: Sequelize.STRING(50), allowNull: false },
      is_enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      academic_year_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'academic_years', key: 'id' }, onDelete: 'RESTRICT' },
      approval_reference: { type: Sequelize.STRING(150), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('college_admission_routes', ['college_id', 'route_code'], { name: 'idx_college_routes_college_code' });

    // 7. programme_categories
    await queryInterface.createTable('programme_categories', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      description: { type: Sequelize.STRING(500), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);

    // 8. courses
    await queryInterface.createTable('courses', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      programme_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      programme_name: { type: Sequelize.STRING(220), allowNull: false },
      short_name: { type: Sequelize.STRING(80), allowNull: true },
      programme_level: { type: Sequelize.ENUM('UG', 'PG', 'INTEGRATED', 'DIPLOMA'), allowNull: false, defaultValue: 'UG' },
      programme_category_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'programme_categories', key: 'id' }, onDelete: 'RESTRICT' },
      faculty_group: { type: Sequelize.STRING(120), allowNull: true },
      duration_years: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 4 },
      duration_semesters: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 8 },
      award_title: { type: Sequelize.STRING(150), allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      default_cap_participation: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      admission_route_type: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'CAP' },
      eligibility_profile_required: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      subject_specific_index_required: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_language_programme: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_professional_programme: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      status: { type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED'), allowNull: false, defaultValue: 'ACTIVE' },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('courses', ['programme_category_id', 'status'], { name: 'idx_courses_cat_status' });

    // 9. affiliations
    await queryInterface.createTable('affiliations', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      college_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'colleges', key: 'id' }, onDelete: 'RESTRICT' },
      course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT' },
      authority: { type: Sequelize.STRING(150), allowNull: false },
      reference_number: { type: Sequelize.STRING(120), allowNull: false },
      approval_date: { type: Sequelize.DATEONLY, allowNull: false },
      valid_from: { type: Sequelize.DATEONLY, allowNull: false },
      valid_to: { type: Sequelize.DATEONLY, allowNull: false },
      document_reference: { type: Sequelize.STRING(255), allowNull: true },
      verification_status: { type: Sequelize.ENUM('PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'), allowNull: false, defaultValue: 'PENDING' },
      verified_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      verified_at: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('affiliations', ['college_id', 'verification_status'], { name: 'idx_affiliations_college_status' });

    // 10. college_courses (stable college <-> course relationship)
    await queryInterface.createTable('college_courses', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      college_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'colleges', key: 'id' }, onDelete: 'RESTRICT' },
      course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT' },
      college_programme_code: { type: Sequelize.STRING(50), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('college_courses', {
      fields: ['college_id', 'course_id'],
      type: 'unique',
      name: 'uq_college_courses_college_course',
    });

    // 11. college_course_offerings (annual offering availability)
    await queryInterface.createTable('college_course_offerings', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      college_course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'college_courses', key: 'id' }, onDelete: 'RESTRICT' },
      academic_year_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'academic_years', key: 'id' }, onDelete: 'RESTRICT' },
      offering_status: { type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'INACTIVE', 'DISCONTINUED', 'PENDING_APPROVAL'), allowNull: false, defaultValue: 'DRAFT' },
      cap_participation: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_self_financing: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      sanctioned_seats: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
      affiliation_required: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      affiliation_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'affiliations', key: 'id' }, onDelete: 'RESTRICT' },
      approval_status: { type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED'), allowNull: false, defaultValue: 'PENDING' },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      admission_type_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'admission_types', key: 'id' }, onDelete: 'RESTRICT' },
      admission_cycle_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'admission_cycles', key: 'id' }, onDelete: 'SET NULL' },
      programme_structure_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'programme_structures', key: 'id' }, onDelete: 'SET NULL' },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('college_course_offerings', {
      fields: ['college_course_id', 'academic_year_id'],
      type: 'unique',
      name: 'uq_offerings_college_course_year',
    });

    // 12. course_intakes (versioned annual sanctioned intake)
    await queryInterface.createTable('course_intakes', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      college_course_offering_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'college_course_offerings', key: 'id' }, onDelete: 'RESTRICT' },
      sanctioned_intake: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      approved_additional_intake: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      effective_total_intake: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      approval_reference: { type: Sequelize.STRING(150), allowNull: true },
      approval_date: { type: Sequelize.DATEONLY, allowNull: true },
      additional_intake_reference: { type: Sequelize.STRING(150), allowNull: true },
      status: { type: Sequelize.ENUM('DRAFT', 'SUBMITTED', 'VERIFIED', 'APPROVED', 'REJECTED', 'PUBLISHED', 'SUPERSEDED'), allowNull: false, defaultValue: 'DRAFT' },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      supersedes_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'course_intakes', key: 'id' }, onDelete: 'SET NULL' },
      submitted_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      verified_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      approved_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      verified_at: { type: Sequelize.DATE, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addConstraint('course_intakes', {
      fields: ['college_course_offering_id', 'version_number'],
      type: 'unique',
      name: 'uq_course_intakes_offering_version',
    });

    // 13. course_eligibility_profiles (preliminary metadata shell)
    await queryInterface.createTable('course_eligibility_profiles', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      public_id: { type: Sequelize.CHAR(36), allowNull: false, unique: true },
      course_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'CASCADE' },
      academic_year_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'academic_years', key: 'id' }, onDelete: 'RESTRICT' },
      qualifying_exam_group: { type: Sequelize.STRING(200), allowNull: false, defaultValue: 'Plus Two / Equivalent' },
      accepted_board_group: { type: Sequelize.STRING(255), allowNull: true },
      accepted_stream_group: { type: Sequelize.STRING(255), allowNull: true },
      mandatory_subjects_enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      minimum_aggregate_enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      minimum_aggregate_value: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      official_reference: { type: Sequelize.STRING(255), allowNull: true },
      remarks: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM('DRAFT', 'ACTIVE', 'RETIRED'), allowNull: false, defaultValue: 'DRAFT' },
      version_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      created_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    }, opts);
    await queryInterface.addIndex('course_eligibility_profiles', ['course_id'], { name: 'idx_eligibility_course' });

    // 14. user_college_assignments (college scoping for COLLEGE_ADMIN / COLLEGE_STAFF)
    await queryInterface.createTable('user_college_assignments', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      college_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, references: { model: 'colleges', key: 'id' }, onDelete: 'CASCADE' },
      is_primary: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      assigned_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      assigned_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      revoked_at: { type: Sequelize.DATE, allowNull: true },
    }, opts);
    await queryInterface.addIndex('user_college_assignments', ['user_id', 'revoked_at'], { name: 'idx_user_college_active' });
    await queryInterface.addIndex('user_college_assignments', ['college_id', 'revoked_at'], { name: 'idx_college_staff_active' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('user_college_assignments');
    await queryInterface.dropTable('course_eligibility_profiles');
    await queryInterface.dropTable('course_intakes');
    await queryInterface.dropTable('college_course_offerings');
    await queryInterface.dropTable('college_courses');
    await queryInterface.dropTable('affiliations');
    await queryInterface.dropTable('courses');
    await queryInterface.dropTable('programme_categories');
    await queryInterface.dropTable('college_admission_routes');
    await queryInterface.dropTable('colleges');
    await queryInterface.dropTable('minority_types');
    await queryInterface.dropTable('management_types');
    await queryInterface.dropTable('college_types');
    await queryInterface.dropTable('university_profiles');
  },
};
