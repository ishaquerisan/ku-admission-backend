'use strict';

const crypto = require('crypto');

/**
 * Consolidated Roles & Permissions Seeder (Production Core)
 *
 * Seeds all 6 system roles, all 238 permissions across all portal modules,
 * and all role-to-permission assignments idempotently.
 */

const ROLES = [
  {
    "code": "COLLEGE_ADMIN",
    "name": "College Administrator",
    "description": "College-scoped administrative access (college mapping added in Level 2).",
    "is_system_role": true,
    "is_active": true
  },
  {
    "code": "COLLEGE_STAFF",
    "name": "College Staff",
    "description": "Limited college-scoped access (college mapping added in Level 2).",
    "is_system_role": true,
    "is_active": true
  },
  {
    "code": "SECTION_STAFF",
    "name": "Section Staff",
    "description": "Access to assigned university section administrative workflows.",
    "is_system_role": true,
    "is_active": true
  },
  {
    "code": "STUDENT",
    "name": "Student",
    "description": "Student admission portal access (registration workflow added in Level 4).",
    "is_system_role": true,
    "is_active": true
  },
  {
    "code": "SUPER_ADMIN",
    "name": "Super Administrator",
    "description": "Complete system administration including security and maintenance controls.",
    "is_system_role": true,
    "is_active": true
  },
  {
    "code": "UNIVERSITY_ADMIN",
    "name": "University Administrator",
    "description": "University-level administration excluding protected super-admin settings.",
    "is_system_role": true,
    "is_active": true
  }
];

const PERMISSIONS = [
  {
    "code": "academic_streams.manage",
    "name": "Manage Academic Streams",
    "module": "academic_streams",
    "action": "manage",
    "description": "Manage Academic Streams"
  },
  {
    "code": "academic_streams.read",
    "name": "View Academic Streams",
    "module": "academic_streams",
    "action": "read",
    "description": "View Academic Streams"
  },
  {
    "code": "academic_subjects.manage",
    "name": "Manage Academic Subjects",
    "module": "academic_subjects",
    "action": "manage",
    "description": "Manage Academic Subjects"
  },
  {
    "code": "academic_subjects.read",
    "name": "View Academic Subjects",
    "module": "academic_subjects",
    "action": "read",
    "description": "View Academic Subjects"
  },
  {
    "code": "academic_years.activate",
    "name": "Activate Academic Years",
    "module": "academic_years",
    "action": "activate",
    "description": "Set an academic year as active/current."
  },
  {
    "code": "academic_years.create",
    "name": "Create Academic Years",
    "module": "academic_years",
    "action": "create",
    "description": "Create new academic year records."
  },
  {
    "code": "academic_years.read",
    "name": "View Academic Years",
    "module": "academic_years",
    "action": "read",
    "description": "List and view academic years."
  },
  {
    "code": "academic_years.update",
    "name": "Update Academic Years",
    "module": "academic_years",
    "action": "update",
    "description": "Update academic year details, close or archive."
  },
  {
    "code": "admission_config.export",
    "name": "Export Admission Configuration",
    "module": "admission_config",
    "action": "export",
    "description": "Export Admission Configuration"
  },
  {
    "code": "admission_config.import",
    "name": "Import Admission Configuration",
    "module": "admission_config",
    "action": "import",
    "description": "Import Admission Configuration"
  },
  {
    "code": "admission_config.read_public",
    "name": "Read Public Admission Configuration",
    "module": "admission_config",
    "action": "read_public",
    "description": "Read Public Admission Configuration"
  },
  {
    "code": "admission_confirmation.accept_student",
    "name": "Accept published allotment as student",
    "module": "admission_confirmation",
    "action": "accept_student",
    "description": "Accept published allotment as student"
  },
  {
    "code": "admission_confirmation.decline_student",
    "name": "Decline published allotment as student",
    "module": "admission_confirmation",
    "action": "decline_student",
    "description": "Decline published allotment as student"
  },
  {
    "code": "admission_confirmation.view",
    "name": "View admission confirmation details",
    "module": "admission_confirmation",
    "action": "view",
    "description": "View admission confirmation details"
  },
  {
    "code": "admission_context.switch",
    "name": "Switch Active Admission Stream Context",
    "module": "admissions_platform",
    "action": "switch",
    "description": "Switch Active Admission Stream Context"
  },
  {
    "code": "admission_cycles.manage",
    "name": "Manage Admission Cycles",
    "module": "admissions_platform",
    "action": "manage",
    "description": "Manage Admission Cycles"
  },
  {
    "code": "admission_cycles.read",
    "name": "View Admission Cycles",
    "module": "admissions_platform",
    "action": "read",
    "description": "View Admission Cycles"
  },
  {
    "code": "admission_fee.manage",
    "name": "Create and publish admission fee schedules",
    "module": "admission_confirmation",
    "action": "manage",
    "description": "Create and publish admission fee schedules"
  },
  {
    "code": "admission_fee.view",
    "name": "View admission fee schedules and assessments",
    "module": "admission_confirmation",
    "action": "view",
    "description": "View admission fee schedules and assessments"
  },
  {
    "code": "admission_reports.view",
    "name": "View admission confirmation and joining reports",
    "module": "admission_confirmation",
    "action": "view",
    "description": "View admission confirmation and joining reports"
  },
  {
    "code": "admission_status.view",
    "name": "View derived admission confirmation status and timeline",
    "module": "admission_confirmation",
    "action": "view",
    "description": "View derived admission confirmation status and timeline"
  },
  {
    "code": "admission_types.manage",
    "name": "Manage Admission Streams/Types",
    "module": "admissions_platform",
    "action": "manage",
    "description": "Manage Admission Streams/Types"
  },
  {
    "code": "admission_types.read",
    "name": "View Admission Streams/Types",
    "module": "admissions_platform",
    "action": "read",
    "description": "View Admission Streams/Types"
  },
  {
    "code": "affiliations.create",
    "name": "Create Affiliations",
    "module": "affiliations",
    "action": "create",
    "description": "Create Affiliations"
  },
  {
    "code": "affiliations.read",
    "name": "View Affiliations",
    "module": "affiliations",
    "action": "read",
    "description": "View Affiliations"
  },
  {
    "code": "affiliations.update",
    "name": "Update Affiliations",
    "module": "affiliations",
    "action": "update",
    "description": "Update Affiliations"
  },
  {
    "code": "affiliations.verify",
    "name": "Verify Affiliations",
    "module": "affiliations",
    "action": "verify",
    "description": "Verify Affiliations"
  },
  {
    "code": "allotment.approve",
    "name": "Approve validated official allotment runs",
    "module": "allotment",
    "action": "approve",
    "description": "Approve validated official allotment runs"
  },
  {
    "code": "allotment.config.manage",
    "name": "Manage allotment policy versions",
    "module": "allotment",
    "action": "manage",
    "description": "Manage allotment policy versions"
  },
  {
    "code": "allotment.config.view",
    "name": "View allotment policy configuration",
    "module": "allotment",
    "action": "view",
    "description": "View allotment policy configuration"
  },
  {
    "code": "allotment.export",
    "name": "Export allotment results and vacancy reports",
    "module": "allotment",
    "action": "export",
    "description": "Export allotment results and vacancy reports"
  },
  {
    "code": "allotment.history.view",
    "name": "View student allotment history and seat movements",
    "module": "allotment",
    "action": "view",
    "description": "View student allotment history and seat movements"
  },
  {
    "code": "allotment.publish",
    "name": "Publish approved official allotment runs",
    "module": "allotment",
    "action": "publish",
    "description": "Publish approved official allotment runs"
  },
  {
    "code": "allotment.result.view",
    "name": "View allotment results and student self-allotments",
    "module": "allotment",
    "action": "view",
    "description": "View allotment results and student self-allotments"
  },
  {
    "code": "allotment.result.view_candidate_details",
    "name": "Inspect candidate-level IGCVR decision traces",
    "module": "allotment",
    "action": "view_candidate_details",
    "description": "Inspect candidate-level IGCVR decision traces"
  },
  {
    "code": "allotment.round.manage",
    "name": "Create, open, and close allotment rounds",
    "module": "allotment",
    "action": "manage",
    "description": "Create, open, and close allotment rounds"
  },
  {
    "code": "allotment.run.cancel",
    "name": "Cancel pending or running allotment runs",
    "module": "allotment",
    "action": "cancel",
    "description": "Cancel pending or running allotment runs"
  },
  {
    "code": "allotment.run.execute",
    "name": "Execute official IGCVR allotment runs",
    "module": "allotment",
    "action": "execute",
    "description": "Execute official IGCVR allotment runs"
  },
  {
    "code": "allotment.run.validate",
    "name": "Validate allotment run inputs and invariants",
    "module": "allotment",
    "action": "validate",
    "description": "Validate allotment run inputs and invariants"
  },
  {
    "code": "allotment.run.view",
    "name": "View allotment runs, phases, and diagnostics",
    "module": "allotment",
    "action": "view",
    "description": "View allotment runs, phases, and diagnostics"
  },
  {
    "code": "allotment.trial.run",
    "name": "Execute isolated IGCVR trial allotment runs",
    "module": "allotment",
    "action": "run",
    "description": "Execute isolated IGCVR trial allotment runs"
  },
  {
    "code": "allotment.vacancy.view",
    "name": "View college/course/category seat vacancies",
    "module": "allotment",
    "action": "view",
    "description": "View college/course/category seat vacancies"
  },
  {
    "code": "applications.create_own",
    "name": "Create Own Application",
    "module": "applications",
    "action": "create_own",
    "description": "Create Own Application"
  },
  {
    "code": "applications.documents.manage_own",
    "name": "Manage Own Application Documents",
    "module": "applications",
    "action": "documents_manage_own",
    "description": "Manage Own Application Documents"
  },
  {
    "code": "applications.export",
    "name": "Export Applications",
    "module": "applications",
    "action": "export",
    "description": "Export Applications"
  },
  {
    "code": "applications.manage_workflow",
    "name": "Manage Application Windows & Workflow",
    "module": "applications",
    "action": "manage_workflow",
    "description": "Manage Application Windows & Workflow"
  },
  {
    "code": "applications.read",
    "name": "View Applications",
    "module": "applications",
    "action": "read",
    "description": "View Applications"
  },
  {
    "code": "applications.read_own",
    "name": "Read Own Applications",
    "module": "applications",
    "action": "read_own",
    "description": "Read Own Applications"
  },
  {
    "code": "applications.search",
    "name": "Search Applications",
    "module": "applications",
    "action": "search",
    "description": "Search Applications"
  },
  {
    "code": "applications.submit_own",
    "name": "Submit Own Application",
    "module": "applications",
    "action": "submit_own",
    "description": "Submit Own Application"
  },
  {
    "code": "applications.update_draft_own",
    "name": "Update Own Application Draft",
    "module": "applications",
    "action": "update_draft_own",
    "description": "Update Own Application Draft"
  },
  {
    "code": "applications.view_audit",
    "name": "View Application Audit & History",
    "module": "applications",
    "action": "view_audit",
    "description": "View Application Audit & History"
  },
  {
    "code": "applications.view_documents",
    "name": "View Application Documents",
    "module": "applications",
    "action": "view_documents",
    "description": "View Application Documents"
  },
  {
    "code": "applications.view_sensitive_claims",
    "name": "View Sensitive Application Claims",
    "module": "applications",
    "action": "view_sensitive_claims",
    "description": "View Sensitive Application Claims"
  },
  {
    "code": "audit_logs.read",
    "name": "View Audit Logs",
    "module": "audit_logs",
    "action": "read",
    "description": "Inspect administrative and security audit logs."
  },
  {
    "code": "board_stream_subjects.manage",
    "name": "Manage Board-Stream Subject Mappings",
    "module": "board_stream_subjects",
    "action": "manage",
    "description": "Manage Board-Stream Subject Mappings"
  },
  {
    "code": "board_stream_subjects.read",
    "name": "View Board-Stream Subject Mappings",
    "module": "board_stream_subjects",
    "action": "read",
    "description": "View Board-Stream Subject Mappings"
  },
  {
    "code": "board_streams.manage",
    "name": "Manage Board-Stream Mappings",
    "module": "board_streams",
    "action": "manage",
    "description": "Manage Board-Stream Mappings"
  },
  {
    "code": "board_streams.read",
    "name": "View Board-Stream Mappings",
    "module": "board_streams",
    "action": "read",
    "description": "View Board-Stream Mappings"
  },
  {
    "code": "college_course_offerings.create",
    "name": "Create College-Course Offerings",
    "module": "college_course_offerings",
    "action": "create",
    "description": "Create College-Course Offerings"
  },
  {
    "code": "college_course_offerings.read",
    "name": "View College-Course Offerings",
    "module": "college_course_offerings",
    "action": "read",
    "description": "View College-Course Offerings"
  },
  {
    "code": "college_course_offerings.update",
    "name": "Update College-Course Offerings",
    "module": "college_course_offerings",
    "action": "update",
    "description": "Update College-Course Offerings"
  },
  {
    "code": "college_reporting.record",
    "name": "Record physical college reporting of allotted students",
    "module": "admission_confirmation",
    "action": "record",
    "description": "Record physical college reporting of allotted students"
  },
  {
    "code": "college_reporting.view",
    "name": "View college reporting status of allotted students",
    "module": "admission_confirmation",
    "action": "view",
    "description": "View college reporting status of allotted students"
  },
  {
    "code": "college_staff.manage",
    "name": "Manage College Staff Accounts",
    "module": "colleges",
    "action": "manage",
    "description": "Allows a College Administrator to create, edit, reset credentials, and deactivate College Staff accounts for their assigned college."
  },
  {
    "code": "college_types.manage",
    "name": "Manage College Types",
    "module": "college_types",
    "action": "manage",
    "description": "Manage College Types"
  },
  {
    "code": "college_users.assign",
    "name": "Assign Staff to Colleges",
    "module": "college_users",
    "action": "assign",
    "description": "Assign Staff to Colleges"
  },
  {
    "code": "college.messages.manage",
    "name": "Participate in College-Section Messaging",
    "module": "college_operations",
    "action": "manage",
    "description": "Participate in College-Section Messaging"
  },
  {
    "code": "college.rank_lists.view",
    "name": "View College Scoped Published Rank Lists",
    "module": "college_operations",
    "action": "read",
    "description": "View College Scoped Published Rank Lists"
  },
  {
    "code": "college.reports.export",
    "name": "View & Export College Admission Registers",
    "module": "college_operations",
    "action": "read",
    "description": "View & Export College Admission Registers"
  },
  {
    "code": "college.spot_admission.configure",
    "name": "Configure & Authorise Spot Admission Sessions",
    "module": "college_operations",
    "action": "manage",
    "description": "Configure & Authorise Spot Admission Sessions"
  },
  {
    "code": "college.spot_admission.manage",
    "name": "Conduct Authorised College Spot Admissions",
    "module": "college_operations",
    "action": "create",
    "description": "Conduct Authorised College Spot Admissions"
  },
  {
    "code": "college.students.view",
    "name": "View College Allotted & Admitted Students",
    "module": "college_operations",
    "action": "read",
    "description": "View College Allotted & Admitted Students"
  },
  {
    "code": "college.tc.issue",
    "name": "Issue & Reissue Transfer Certificates",
    "module": "college_operations",
    "action": "create",
    "description": "Issue & Reissue Transfer Certificates"
  },
  {
    "code": "college.tc.view",
    "name": "View Transfer Certificates",
    "module": "college_operations",
    "action": "read",
    "description": "View Transfer Certificates"
  },
  {
    "code": "college.transfers.acknowledge",
    "name": "Acknowledge College Transfer In/Out",
    "module": "college_operations",
    "action": "update",
    "description": "Acknowledge College Transfer In/Out"
  },
  {
    "code": "college.transfers.manage",
    "name": "Create & Approve Official Student Transfers",
    "module": "college_operations",
    "action": "manage",
    "description": "Create & Approve Official Student Transfers"
  },
  {
    "code": "college.transfers.view",
    "name": "View College Transferred Students",
    "module": "college_operations",
    "action": "read",
    "description": "View College Transferred Students"
  },
  {
    "code": "college.vacancy.view",
    "name": "View Seat Matrix, Quotas & Live Vacancies",
    "module": "college_operations",
    "action": "read",
    "description": "View Seat Matrix, Quotas & Live Vacancies"
  },
  {
    "code": "colleges.change_status",
    "name": "Change College Status",
    "module": "colleges",
    "action": "change_status",
    "description": "Change College Status"
  },
  {
    "code": "colleges.create",
    "name": "Create Colleges",
    "module": "colleges",
    "action": "create",
    "description": "Create Colleges"
  },
  {
    "code": "colleges.read",
    "name": "View Colleges",
    "module": "colleges",
    "action": "read",
    "description": "View Colleges"
  },
  {
    "code": "colleges.update",
    "name": "Update Colleges",
    "module": "colleges",
    "action": "update",
    "description": "Update Colleges"
  },
  {
    "code": "course_evaluations.export",
    "name": "Export Course Evaluations",
    "module": "course_evaluations",
    "action": "export",
    "description": "Export Course Evaluations"
  },
  {
    "code": "course_evaluations.preview",
    "name": "Run Course Evaluation Preview",
    "module": "course_evaluations",
    "action": "preview",
    "description": "Run Course Evaluation Preview"
  },
  {
    "code": "course_evaluations.read",
    "name": "View Course Evaluations",
    "module": "course_evaluations",
    "action": "read",
    "description": "View Course Evaluations"
  },
  {
    "code": "course_evaluations.recalculate",
    "name": "Recalculate Course Evaluations",
    "module": "course_evaluations",
    "action": "recalculate",
    "description": "Recalculate Course Evaluations"
  },
  {
    "code": "course_evaluations.run_batch",
    "name": "Run Bulk Course Evaluation Batch",
    "module": "course_evaluations",
    "action": "run_batch",
    "description": "Run Bulk Course Evaluation Batch"
  },
  {
    "code": "course_evaluations.view_sensitive_inputs",
    "name": "View Sensitive Evaluation Inputs",
    "module": "course_evaluations",
    "action": "view_sensitive_inputs",
    "description": "View Sensitive Evaluation Inputs"
  },
  {
    "code": "course_intakes.amend",
    "name": "Amend Approved Intake Records",
    "module": "course_intakes",
    "action": "amend",
    "description": "Amend Approved Intake Records"
  },
  {
    "code": "course_intakes.approve",
    "name": "Approve Intake Records",
    "module": "course_intakes",
    "action": "approve",
    "description": "Approve Intake Records"
  },
  {
    "code": "course_intakes.create",
    "name": "Create Intake Records",
    "module": "course_intakes",
    "action": "create",
    "description": "Create Intake Records"
  },
  {
    "code": "course_intakes.read",
    "name": "View Sanctioned Intakes",
    "module": "course_intakes",
    "action": "read",
    "description": "View Sanctioned Intakes"
  },
  {
    "code": "course_intakes.reject",
    "name": "Reject Intake Records",
    "module": "course_intakes",
    "action": "reject",
    "description": "Reject Intake Records"
  },
  {
    "code": "course_intakes.submit",
    "name": "Submit Intake for Verification",
    "module": "course_intakes",
    "action": "submit",
    "description": "Submit Intake for Verification"
  },
  {
    "code": "course_intakes.update",
    "name": "Update Draft Intake Records",
    "module": "course_intakes",
    "action": "update",
    "description": "Update Draft Intake Records"
  },
  {
    "code": "course_intakes.verify",
    "name": "Verify Intake Records",
    "module": "course_intakes",
    "action": "verify",
    "description": "Verify Intake Records"
  },
  {
    "code": "courses.change_status",
    "name": "Change Course Status",
    "module": "courses",
    "action": "change_status",
    "description": "Change Course Status"
  },
  {
    "code": "courses.create",
    "name": "Create Courses/Programmes",
    "module": "courses",
    "action": "create",
    "description": "Create Courses/Programmes"
  },
  {
    "code": "courses.read",
    "name": "View Courses/Programmes",
    "module": "courses",
    "action": "read",
    "description": "View Courses/Programmes"
  },
  {
    "code": "courses.update",
    "name": "Update Courses/Programmes",
    "module": "courses",
    "action": "update",
    "description": "Update Courses/Programmes"
  },
  {
    "code": "dashboard.read",
    "name": "View Dashboard",
    "module": "dashboard",
    "action": "read",
    "description": "View dashboard overview and summary metrics."
  },
  {
    "code": "defect_memo.create",
    "name": "Issue formal defect memo for missing/defective originals",
    "module": "admission_confirmation",
    "action": "create",
    "description": "Issue formal defect memo for missing/defective originals"
  },
  {
    "code": "defect_memo.resolve",
    "name": "Resolve or reject defect memos",
    "module": "admission_confirmation",
    "action": "resolve",
    "description": "Resolve or reject defect memos"
  },
  {
    "code": "defect_memo.respond_student",
    "name": "Acknowledge and respond to defect memos as student",
    "module": "admission_confirmation",
    "action": "respond_student",
    "description": "Acknowledge and respond to defect memos as student"
  },
  {
    "code": "defect_memo.reverify",
    "name": "Re-verify student defect memo correction",
    "module": "admission_confirmation",
    "action": "reverify",
    "description": "Re-verify student defect memo correction"
  },
  {
    "code": "defect_memo.view",
    "name": "View defect memos and student responses",
    "module": "admission_confirmation",
    "action": "view",
    "description": "View defect memos and student responses"
  },
  {
    "code": "document_verification.verify",
    "name": "Record physical original document verification",
    "module": "admission_confirmation",
    "action": "verify",
    "description": "Record physical original document verification"
  },
  {
    "code": "document_verification.view",
    "name": "View original document verification checklist",
    "module": "admission_confirmation",
    "action": "view",
    "description": "View original document verification checklist"
  },
  {
    "code": "education_boards.change_status",
    "name": "Change Education Board Status",
    "module": "education_boards",
    "action": "change_status",
    "description": "Change Education Board Status"
  },
  {
    "code": "education_boards.create",
    "name": "Create Education Boards",
    "module": "education_boards",
    "action": "create",
    "description": "Create Education Boards"
  },
  {
    "code": "education_boards.read",
    "name": "View Education Boards",
    "module": "education_boards",
    "action": "read",
    "description": "View Education Boards"
  },
  {
    "code": "education_boards.update",
    "name": "Update Education Boards",
    "module": "education_boards",
    "action": "update",
    "description": "Update Education Boards"
  },
  {
    "code": "eligibility_profiles.read",
    "name": "View Course Eligibility Profiles",
    "module": "eligibility_profiles",
    "action": "read",
    "description": "View Course Eligibility Profiles"
  },
  {
    "code": "eligibility_profiles.update",
    "name": "Update Course Eligibility Profiles",
    "module": "eligibility_profiles",
    "action": "update",
    "description": "Update Course Eligibility Profiles"
  },
  {
    "code": "eligibility_rules.approve",
    "name": "Approve Calculation Rule Sets",
    "module": "eligibility_rules",
    "action": "approve",
    "description": "Approve Calculation Rule Sets"
  },
  {
    "code": "eligibility_rules.create",
    "name": "Create Calculation Rule Sets",
    "module": "eligibility_rules",
    "action": "create",
    "description": "Create Calculation Rule Sets"
  },
  {
    "code": "eligibility_rules.publish",
    "name": "Publish Calculation Rule Sets",
    "module": "eligibility_rules",
    "action": "publish",
    "description": "Publish Calculation Rule Sets"
  },
  {
    "code": "eligibility_rules.read",
    "name": "View Eligibility & Index Rules",
    "module": "eligibility_rules",
    "action": "read",
    "description": "View Eligibility & Index Rules"
  },
  {
    "code": "eligibility_rules.submit_approval",
    "name": "Submit Rule Sets for Approval",
    "module": "eligibility_rules",
    "action": "submit_approval",
    "description": "Submit Rule Sets for Approval"
  },
  {
    "code": "eligibility_rules.test",
    "name": "Simulate & Test Calculation Rules",
    "module": "eligibility_rules",
    "action": "test",
    "description": "Simulate & Test Calculation Rules"
  },
  {
    "code": "eligibility_rules.update",
    "name": "Update Draft Rule Sets",
    "module": "eligibility_rules",
    "action": "update",
    "description": "Update Draft Rule Sets"
  },
  {
    "code": "examination_schemes.activate",
    "name": "Activate Examination Schemes",
    "module": "examination_schemes",
    "action": "activate",
    "description": "Activate Examination Schemes"
  },
  {
    "code": "examination_schemes.approve",
    "name": "Approve Examination Schemes",
    "module": "examination_schemes",
    "action": "approve",
    "description": "Approve Examination Schemes"
  },
  {
    "code": "examination_schemes.create",
    "name": "Create Examination Schemes",
    "module": "examination_schemes",
    "action": "create",
    "description": "Create Examination Schemes"
  },
  {
    "code": "examination_schemes.read",
    "name": "View Examination Schemes",
    "module": "examination_schemes",
    "action": "read",
    "description": "View Examination Schemes"
  },
  {
    "code": "examination_schemes.retire",
    "name": "Retire Examination Schemes",
    "module": "examination_schemes",
    "action": "retire",
    "description": "Retire Examination Schemes"
  },
  {
    "code": "examination_schemes.submit",
    "name": "Submit Examination Schemes",
    "module": "examination_schemes",
    "action": "submit",
    "description": "Submit Examination Schemes"
  },
  {
    "code": "examination_schemes.update",
    "name": "Update Examination Schemes",
    "module": "examination_schemes",
    "action": "update",
    "description": "Update Examination Schemes"
  },
  {
    "code": "grade_conversion_rules.manage",
    "name": "Manage Grade Conversion Rules",
    "module": "grade_conversion_rules",
    "action": "manage",
    "description": "Manage Grade Conversion Rules"
  },
  {
    "code": "grade_conversion_rules.read",
    "name": "View Grade Conversion Rules",
    "module": "grade_conversion_rules",
    "action": "read",
    "description": "View Grade Conversion Rules"
  },
  {
    "code": "joining.cancel",
    "name": "Cancel or reverse joining with audit reason",
    "module": "admission_confirmation",
    "action": "cancel",
    "description": "Cancel or reverse joining with audit reason"
  },
  {
    "code": "joining.convert_to_permanent",
    "name": "Convert temporary joining to permanent joining",
    "module": "admission_confirmation",
    "action": "convert_to_permanent",
    "description": "Convert temporary joining to permanent joining"
  },
  {
    "code": "joining.permanent",
    "name": "Record permanent joining at allotted college",
    "module": "admission_confirmation",
    "action": "permanent",
    "description": "Record permanent joining at allotted college"
  },
  {
    "code": "joining.temporary",
    "name": "Record temporary joining at allotted college",
    "module": "admission_confirmation",
    "action": "temporary",
    "description": "Record temporary joining at allotted college"
  },
  {
    "code": "management_types.manage",
    "name": "Manage Management Types",
    "module": "management_types",
    "action": "manage",
    "description": "Manage Management Types"
  },
  {
    "code": "master_data.export",
    "name": "Export Master Data",
    "module": "master_data",
    "action": "export",
    "description": "Export Master Data"
  },
  {
    "code": "master_data.import",
    "name": "Import Master Data",
    "module": "master_data",
    "action": "import",
    "description": "Import Master Data"
  },
  {
    "code": "password.change",
    "name": "Change Own Password",
    "module": "password",
    "action": "change",
    "description": "Change own account password."
  },
  {
    "code": "payment.export",
    "name": "Export payment reports",
    "module": "admission_confirmation",
    "action": "export",
    "description": "Export payment reports"
  },
  {
    "code": "payment.initiate",
    "name": "Initiate SBI e-Pay admission fee payment",
    "module": "admission_confirmation",
    "action": "initiate",
    "description": "Initiate SBI e-Pay admission fee payment"
  },
  {
    "code": "payment.reconcile",
    "name": "Run server-side SBI e-Pay payment reconciliation",
    "module": "admission_confirmation",
    "action": "reconcile",
    "description": "Run server-side SBI e-Pay payment reconciliation"
  },
  {
    "code": "payment.view_college_scope",
    "name": "View read-only payment status for college allotted students",
    "module": "admission_confirmation",
    "action": "view_college_scope",
    "description": "View read-only payment status for college allotted students"
  },
  {
    "code": "payment.view_own",
    "name": "View own payment attempts and receipts",
    "module": "admission_confirmation",
    "action": "view_own",
    "description": "View own payment attempts and receipts"
  },
  {
    "code": "payment.view_university_scope",
    "name": "View university-wide payment transactions and summary",
    "module": "admission_confirmation",
    "action": "view_university_scope",
    "description": "View university-wide payment transactions and summary"
  },
  {
    "code": "permissions.read",
    "name": "View Permissions",
    "module": "permissions",
    "action": "read",
    "description": "View available system permissions."
  },
  {
    "code": "preference.create",
    "name": "Create draft preference list",
    "module": "allotment",
    "action": "create",
    "description": "Create draft preference list"
  },
  {
    "code": "preference.lock",
    "name": "Lock preference list for allotment",
    "module": "allotment",
    "action": "lock",
    "description": "Lock preference list for allotment"
  },
  {
    "code": "preference.reopen",
    "name": "Reopen locked student preference list",
    "module": "allotment",
    "action": "reopen",
    "description": "Reopen locked student preference list"
  },
  {
    "code": "preference.submit",
    "name": "Submit preference list",
    "module": "allotment",
    "action": "submit",
    "description": "Submit preference list"
  },
  {
    "code": "preference.update",
    "name": "Update and reorder draft preferences",
    "module": "allotment",
    "action": "update",
    "description": "Update and reorder draft preferences"
  },
  {
    "code": "preference.view",
    "name": "View own preference list and available offerings",
    "module": "allotment",
    "action": "view",
    "description": "View own preference list and available offerings"
  },
  {
    "code": "preference.view_admin",
    "name": "View all student preferences and reports",
    "module": "allotment",
    "action": "view_admin",
    "description": "View all student preferences and reports"
  },
  {
    "code": "profile.read",
    "name": "View Own Profile",
    "module": "profile",
    "action": "read",
    "description": "View own user profile."
  },
  {
    "code": "profile.update",
    "name": "Update Own Profile",
    "module": "profile",
    "action": "update",
    "description": "Update own user profile."
  },
  {
    "code": "programme_categories.manage",
    "name": "Manage Programme Categories",
    "module": "programme_categories",
    "action": "manage",
    "description": "Manage Programme Categories"
  },
  {
    "code": "programme_structures.manage",
    "name": "Manage Programme Structures",
    "module": "admissions_platform",
    "action": "manage",
    "description": "Manage Programme Structures"
  },
  {
    "code": "programme_structures.read",
    "name": "View Programme Structures",
    "module": "admissions_platform",
    "action": "read",
    "description": "View Programme Structures"
  },
  {
    "code": "qualification_types.manage",
    "name": "Manage Qualification Types",
    "module": "admissions_platform",
    "action": "manage",
    "description": "Manage Qualification Types"
  },
  {
    "code": "qualification_types.read",
    "name": "View Qualification Types",
    "module": "admissions_platform",
    "action": "read",
    "description": "View Qualification Types"
  },
  {
    "code": "rank_list.approve",
    "name": "Approve submitted rank list batches",
    "module": "rank_lists",
    "action": "approve",
    "description": "Approve submitted rank list batches"
  },
  {
    "code": "rank_list.correction.approve",
    "name": "Approve or reject rank list correction requests",
    "module": "rank_lists",
    "action": "approve",
    "description": "Approve or reject rank list correction requests"
  },
  {
    "code": "rank_list.correction.request",
    "name": "Request rank list entry corrections",
    "module": "rank_lists",
    "action": "request",
    "description": "Request rank list entry corrections"
  },
  {
    "code": "rank_list.export",
    "name": "Export rank lists to CSV/reports",
    "module": "rank_lists",
    "action": "export",
    "description": "Export rank lists to CSV/reports"
  },
  {
    "code": "rank_list.generate.official",
    "name": "Generate official rank list batches",
    "module": "rank_lists",
    "action": "official",
    "description": "Generate official rank list batches"
  },
  {
    "code": "rank_list.generate.preview",
    "name": "Generate preview rank list batches",
    "module": "rank_lists",
    "action": "preview",
    "description": "Generate preview rank list batches"
  },
  {
    "code": "rank_list.policy.approve",
    "name": "Approve submitted rank list policy versions",
    "module": "rank_lists",
    "action": "approve",
    "description": "Approve submitted rank list policy versions"
  },
  {
    "code": "rank_list.policy.create",
    "name": "Create rank list policy sets and versions",
    "module": "rank_lists",
    "action": "create",
    "description": "Create rank list policy sets and versions"
  },
  {
    "code": "rank_list.policy.publish",
    "name": "Publish approved rank list policy versions",
    "module": "rank_lists",
    "action": "publish",
    "description": "Publish approved rank list policy versions"
  },
  {
    "code": "rank_list.policy.submit",
    "name": "Submit rank list policy versions for approval",
    "module": "rank_lists",
    "action": "submit",
    "description": "Submit rank list policy versions for approval"
  },
  {
    "code": "rank_list.policy.update",
    "name": "Update draft rank list policy versions",
    "module": "rank_lists",
    "action": "update",
    "description": "Update draft rank list policy versions"
  },
  {
    "code": "rank_list.policy.view",
    "name": "View rank list policies and tie-break rules",
    "module": "rank_lists",
    "action": "view",
    "description": "View rank list policies and tie-break rules"
  },
  {
    "code": "rank_list.publish",
    "name": "Publish approved rank list batches",
    "module": "rank_lists",
    "action": "publish",
    "description": "Publish approved rank list batches"
  },
  {
    "code": "rank_list.reject",
    "name": "Reject or return rank list batches for correction",
    "module": "rank_lists",
    "action": "reject",
    "description": "Reject or return rank list batches for correction"
  },
  {
    "code": "rank_list.student.view",
    "name": "View own published rank positions",
    "module": "rank_lists",
    "action": "view",
    "description": "View own published rank positions"
  },
  {
    "code": "rank_list.submit",
    "name": "Submit rank list batches for approval",
    "module": "rank_lists",
    "action": "submit",
    "description": "Submit rank list batches for approval"
  },
  {
    "code": "rank_list.validate",
    "name": "Validate rank list batches",
    "module": "rank_lists",
    "action": "validate",
    "description": "Validate rank list batches"
  },
  {
    "code": "rank_list.view",
    "name": "View generated rank lists and validation reports",
    "module": "rank_lists",
    "action": "view",
    "description": "View generated rank lists and validation reports"
  },
  {
    "code": "rank_list.view_candidate_details",
    "name": "View candidate tie-break and claim snapshots in rank lists",
    "module": "rank_lists",
    "action": "view_candidate_details",
    "description": "View candidate tie-break and claim snapshots in rank lists"
  },
  {
    "code": "ranking_policies.manage",
    "name": "Manage Stream Ranking Policies",
    "module": "admissions_platform",
    "action": "manage",
    "description": "Manage Stream Ranking Policies"
  },
  {
    "code": "ranking_policies.publish",
    "name": "Publish Stream Ranking Policies",
    "module": "admissions_platform",
    "action": "publish",
    "description": "Publish Stream Ranking Policies"
  },
  {
    "code": "ranking_policies.read",
    "name": "View Stream Ranking Policies",
    "module": "admissions_platform",
    "action": "read",
    "description": "View Stream Ranking Policies"
  },
  {
    "code": "reservation.additional_seats.manage",
    "name": "Configure over-and-above additional seat rules",
    "module": "reservation",
    "action": "manage",
    "description": "Configure over-and-above additional seat rules"
  },
  {
    "code": "reservation.category.manage",
    "name": "Manage reservation categories and subcategories",
    "module": "reservation",
    "action": "manage",
    "description": "Manage reservation categories and subcategories"
  },
  {
    "code": "reservation.conversion.manage",
    "name": "Configure vacancy conversion chains",
    "module": "reservation",
    "action": "manage",
    "description": "Configure vacancy conversion chains"
  },
  {
    "code": "reservation.policy.approve",
    "name": "Approve submitted reservation policy versions",
    "module": "reservation",
    "action": "approve",
    "description": "Approve submitted reservation policy versions"
  },
  {
    "code": "reservation.policy.create",
    "name": "Create reservation policy sets and versions",
    "module": "reservation",
    "action": "create",
    "description": "Create reservation policy sets and versions"
  },
  {
    "code": "reservation.policy.publish",
    "name": "Publish approved reservation policy versions",
    "module": "reservation",
    "action": "publish",
    "description": "Publish approved reservation policy versions"
  },
  {
    "code": "reservation.policy.submit",
    "name": "Submit reservation policy versions for approval",
    "module": "reservation",
    "action": "submit",
    "description": "Submit reservation policy versions for approval"
  },
  {
    "code": "reservation.policy.update",
    "name": "Update draft reservation policy versions",
    "module": "reservation",
    "action": "update",
    "description": "Update draft reservation policy versions"
  },
  {
    "code": "reservation.policy.view",
    "name": "View reservation policies and versions",
    "module": "reservation",
    "action": "view",
    "description": "View reservation policies and versions"
  },
  {
    "code": "roles.assign_permissions",
    "name": "Assign Permissions to Roles",
    "module": "roles",
    "action": "assign_permissions",
    "description": "Modify permission mappings for roles."
  },
  {
    "code": "roles.create",
    "name": "Create Roles",
    "module": "roles",
    "action": "create",
    "description": "Create custom roles."
  },
  {
    "code": "roles.read",
    "name": "View Roles",
    "module": "roles",
    "action": "read",
    "description": "List and view roles."
  },
  {
    "code": "roles.update",
    "name": "Update Roles",
    "module": "roles",
    "action": "update",
    "description": "Update role metadata and status."
  },
  {
    "code": "seat_matrix.adjust.approve",
    "name": "Approve or reject manual seat matrix adjustments",
    "module": "seat_matrix",
    "action": "approve",
    "description": "Approve or reject manual seat matrix adjustments"
  },
  {
    "code": "seat_matrix.adjust.request",
    "name": "Request controlled manual seat matrix adjustments",
    "module": "seat_matrix",
    "action": "request",
    "description": "Request controlled manual seat matrix adjustments"
  },
  {
    "code": "seat_matrix.approve",
    "name": "Approve seat matrix batches",
    "module": "seat_matrix",
    "action": "approve",
    "description": "Approve seat matrix batches"
  },
  {
    "code": "seat_matrix.college.acknowledge",
    "name": "Acknowledge or report discrepancy on published matrix",
    "module": "seat_matrix",
    "action": "acknowledge",
    "description": "Acknowledge or report discrepancy on published matrix"
  },
  {
    "code": "seat_matrix.college.view",
    "name": "View published seat matrices for assigned college",
    "module": "seat_matrix",
    "action": "view",
    "description": "View published seat matrices for assigned college"
  },
  {
    "code": "seat_matrix.department.view",
    "name": "View published seat matrices for university department",
    "module": "seat_matrix",
    "action": "view",
    "description": "View published seat matrices for university department"
  },
  {
    "code": "seat_matrix.export",
    "name": "Export seat matrix reports",
    "module": "seat_matrix",
    "action": "export",
    "description": "Export seat matrix reports"
  },
  {
    "code": "seat_matrix.generate",
    "name": "Generate seat matrix previews and official batches",
    "module": "seat_matrix",
    "action": "generate",
    "description": "Generate seat matrix previews and official batches"
  },
  {
    "code": "seat_matrix.publish",
    "name": "Publish approved seat matrices for Level 7",
    "module": "seat_matrix",
    "action": "publish",
    "description": "Publish approved seat matrices for Level 7"
  },
  {
    "code": "seat_matrix.submit",
    "name": "Submit seat matrix batches for approval",
    "module": "seat_matrix",
    "action": "submit",
    "description": "Submit seat matrix batches for approval"
  },
  {
    "code": "seat_matrix.validate",
    "name": "Validate seat matrix batches",
    "module": "seat_matrix",
    "action": "validate",
    "description": "Validate seat matrix batches"
  },
  {
    "code": "seat_matrix.view",
    "name": "View generated seat matrices and breakdowns",
    "module": "seat_matrix",
    "action": "view",
    "description": "View generated seat matrices and breakdowns"
  },
  {
    "code": "section.corrections.process",
    "name": "Review & Apply Student Correction Requests",
    "module": "section_admin",
    "action": "manage",
    "description": "Review & Apply Student Correction Requests"
  },
  {
    "code": "section.dashboard.view",
    "name": "View Section Administration Dashboard",
    "module": "section_admin",
    "action": "read",
    "description": "View Section Administration Dashboard"
  },
  {
    "code": "section.memos.approve",
    "name": "Approve Re-admit / Reconsider Memos (Maker-Checker)",
    "module": "section_admin",
    "action": "approve",
    "description": "Approve Re-admit / Reconsider Memos (Maker-Checker)"
  },
  {
    "code": "section.memos.issue",
    "name": "Draft & Issue Re-admit / Reconsider Memos",
    "module": "section_admin",
    "action": "create",
    "description": "Draft & Issue Re-admit / Reconsider Memos"
  },
  {
    "code": "section.refunds.process",
    "name": "Review, Approve & Reconcile Refunds",
    "module": "section_admin",
    "action": "manage",
    "description": "Review, Approve & Reconcile Refunds"
  },
  {
    "code": "section.refunds.view",
    "name": "View Refund Queue & Reconciliation",
    "module": "section_admin",
    "action": "read",
    "description": "View Refund Queue & Reconciliation"
  },
  {
    "code": "section.reports.export",
    "name": "Export Section Administration Registers",
    "module": "section_admin",
    "action": "read",
    "description": "Export Section Administration Registers"
  },
  {
    "code": "section.special_admissions.manage",
    "name": "Configure & Evaluate Special Admission Routes",
    "module": "section_admin",
    "action": "manage",
    "description": "Configure & Evaluate Special Admission Routes"
  },
  {
    "code": "section.statistics.view",
    "name": "View Live Section Admission Statistics",
    "module": "section_admin",
    "action": "read",
    "description": "View Live Section Admission Statistics"
  },
  {
    "code": "section.students.edit",
    "name": "Controlled Student Profile Editing",
    "module": "section_admin",
    "action": "update",
    "description": "Controlled Student Profile Editing"
  },
  {
    "code": "section.students.verify",
    "name": "Verify Student Profile & Claims",
    "module": "section_admin",
    "action": "update",
    "description": "Verify Student Profile & Claims"
  },
  {
    "code": "section.students.view",
    "name": "Search & View Section Students",
    "module": "section_admin",
    "action": "read",
    "description": "Search & View Section Students"
  },
  {
    "code": "section.trial_registration.manage",
    "name": "Manage Isolated Trial Student Registrations",
    "module": "section_admin",
    "action": "manage",
    "description": "Manage Isolated Trial Student Registrations"
  },
  {
    "code": "section.work_queue.view",
    "name": "View Section Staff Work Queue",
    "module": "section_admin",
    "action": "read",
    "description": "View Section Staff Work Queue"
  },
  {
    "code": "stream_forms.manage",
    "name": "Manage Stream Form Configurations",
    "module": "admissions_platform",
    "action": "manage",
    "description": "Manage Stream Form Configurations"
  },
  {
    "code": "stream_forms.read",
    "name": "View Stream Form Configurations",
    "module": "admissions_platform",
    "action": "read",
    "description": "View Stream Form Configurations"
  },
  {
    "code": "student_profile.read_own",
    "name": "Read Own Student Profile",
    "module": "student_profiles",
    "action": "read_own",
    "description": "Read Own Student Profile"
  },
  {
    "code": "student_profile.update_own",
    "name": "Update Own Student Profile",
    "module": "student_profiles",
    "action": "update_own",
    "description": "Update Own Student Profile"
  },
  {
    "code": "student_profiles.export",
    "name": "Export Student Profiles",
    "module": "student_profiles",
    "action": "export",
    "description": "Export Student Profiles"
  },
  {
    "code": "student_profiles.read",
    "name": "View Student Profiles",
    "module": "student_profiles",
    "action": "read",
    "description": "View Student Profiles"
  },
  {
    "code": "student_profiles.search",
    "name": "Search Student Profiles",
    "module": "student_profiles",
    "action": "search",
    "description": "Search Student Profiles"
  },
  {
    "code": "subject_combination_rules.manage",
    "name": "Manage Subject Combination Rules",
    "module": "subject_combination_rules",
    "action": "manage",
    "description": "Manage Subject Combination Rules"
  },
  {
    "code": "subject_combination_rules.read",
    "name": "View Subject Combination Rules",
    "module": "subject_combination_rules",
    "action": "read",
    "description": "View Subject Combination Rules"
  },
  {
    "code": "system_settings.read",
    "name": "View System Settings",
    "module": "system_settings",
    "action": "read",
    "description": "View system configuration settings."
  },
  {
    "code": "system_settings.update",
    "name": "Update System Settings",
    "module": "system_settings",
    "action": "update",
    "description": "Modify general system configuration settings."
  },
  {
    "code": "university_profile.read",
    "name": "View University Profile",
    "module": "university_profile",
    "action": "read",
    "description": "View University Profile"
  },
  {
    "code": "university_profile.update",
    "name": "Update University Profile",
    "module": "university_profile",
    "action": "update",
    "description": "Update University Profile"
  },
  {
    "code": "users.activate",
    "name": "Activate/Deactivate Users",
    "module": "users",
    "action": "activate",
    "description": "Change user account status."
  },
  {
    "code": "users.create",
    "name": "Create Users",
    "module": "users",
    "action": "create",
    "description": "Create new user accounts."
  },
  {
    "code": "users.read",
    "name": "View Users",
    "module": "users",
    "action": "read",
    "description": "List and view user accounts."
  },
  {
    "code": "users.update",
    "name": "Update Users",
    "module": "users",
    "action": "update",
    "description": "Edit user profile details and trigger password resets."
  }
];

const ROLE_PERMISSION_CODES = {
  "COLLEGE_ADMIN": [
    "academic_years.read",
    "admission_config.read_public",
    "admission_confirmation.view",
    "admission_cycles.read",
    "admission_status.view",
    "admission_types.read",
    "affiliations.read",
    "college_course_offerings.read",
    "college_reporting.record",
    "college_reporting.view",
    "college_staff.manage",
    "college.messages.manage",
    "college.rank_lists.view",
    "college.reports.export",
    "college.spot_admission.manage",
    "college.students.view",
    "college.tc.issue",
    "college.tc.view",
    "college.transfers.acknowledge",
    "college.transfers.view",
    "college.vacancy.view",
    "colleges.read",
    "course_intakes.create",
    "course_intakes.read",
    "course_intakes.submit",
    "course_intakes.update",
    "courses.read",
    "dashboard.read",
    "defect_memo.create",
    "defect_memo.resolve",
    "defect_memo.reverify",
    "defect_memo.view",
    "document_verification.verify",
    "document_verification.view",
    "joining.cancel",
    "joining.convert_to_permanent",
    "joining.permanent",
    "joining.temporary",
    "password.change",
    "payment.view_college_scope",
    "profile.read",
    "profile.update",
    "seat_matrix.college.acknowledge",
    "seat_matrix.college.view"
  ],
  "COLLEGE_STAFF": [
    "academic_years.read",
    "admission_config.read_public",
    "admission_confirmation.view",
    "admission_cycles.read",
    "admission_status.view",
    "admission_types.read",
    "affiliations.read",
    "college_course_offerings.read",
    "college_reporting.record",
    "college_reporting.view",
    "college.messages.manage",
    "college.rank_lists.view",
    "college.reports.export",
    "college.spot_admission.manage",
    "college.students.view",
    "college.tc.issue",
    "college.tc.view",
    "college.transfers.acknowledge",
    "college.transfers.view",
    "college.vacancy.view",
    "colleges.read",
    "course_intakes.create",
    "course_intakes.read",
    "course_intakes.submit",
    "course_intakes.update",
    "courses.read",
    "dashboard.read",
    "defect_memo.create",
    "defect_memo.resolve",
    "defect_memo.reverify",
    "defect_memo.view",
    "document_verification.verify",
    "document_verification.view",
    "joining.cancel",
    "joining.convert_to_permanent",
    "joining.permanent",
    "joining.temporary",
    "password.change",
    "payment.view_college_scope",
    "profile.read",
    "profile.update",
    "seat_matrix.college.acknowledge",
    "seat_matrix.college.view"
  ],
  "SECTION_STAFF": [
    "academic_streams.read",
    "academic_subjects.read",
    "academic_years.read",
    "admission_config.read_public",
    "admission_confirmation.view",
    "admission_context.switch",
    "admission_cycles.read",
    "admission_fee.view",
    "admission_reports.view",
    "admission_status.view",
    "admission_types.read",
    "affiliations.read",
    "allotment.config.view",
    "allotment.export",
    "allotment.history.view",
    "allotment.result.view",
    "allotment.result.view_candidate_details",
    "allotment.run.validate",
    "allotment.run.view",
    "allotment.trial.run",
    "allotment.vacancy.view",
    "applications.read",
    "applications.search",
    "applications.view_audit",
    "applications.view_documents",
    "board_stream_subjects.read",
    "board_streams.read",
    "college_course_offerings.create",
    "college_course_offerings.read",
    "college_course_offerings.update",
    "college_reporting.view",
    "college.messages.manage",
    "college.rank_lists.view",
    "college.reports.export",
    "college.spot_admission.configure",
    "college.spot_admission.manage",
    "college.students.view",
    "college.tc.view",
    "college.transfers.manage",
    "college.transfers.view",
    "college.vacancy.view",
    "colleges.change_status",
    "colleges.create",
    "colleges.read",
    "colleges.update",
    "course_evaluations.preview",
    "course_evaluations.read",
    "course_intakes.read",
    "course_intakes.verify",
    "courses.change_status",
    "courses.create",
    "courses.read",
    "courses.update",
    "dashboard.read",
    "defect_memo.resolve",
    "defect_memo.view",
    "document_verification.view",
    "education_boards.read",
    "eligibility_profiles.read",
    "eligibility_rules.read",
    "eligibility_rules.test",
    "examination_schemes.read",
    "grade_conversion_rules.read",
    "password.change",
    "payment.reconcile",
    "payment.view_university_scope",
    "preference.view_admin",
    "profile.read",
    "profile.update",
    "programme_structures.read",
    "qualification_types.read",
    "rank_list.correction.request",
    "rank_list.export",
    "rank_list.generate.preview",
    "rank_list.policy.view",
    "rank_list.submit",
    "rank_list.validate",
    "rank_list.view",
    "rank_list.view_candidate_details",
    "ranking_policies.read",
    "reservation.policy.create",
    "reservation.policy.submit",
    "reservation.policy.update",
    "reservation.policy.view",
    "seat_matrix.adjust.approve",
    "seat_matrix.adjust.request",
    "seat_matrix.approve",
    "seat_matrix.generate",
    "seat_matrix.publish",
    "seat_matrix.submit",
    "seat_matrix.validate",
    "seat_matrix.view",
    "section.corrections.process",
    "section.dashboard.view",
    "section.memos.approve",
    "section.memos.issue",
    "section.refunds.process",
    "section.refunds.view",
    "section.reports.export",
    "section.special_admissions.manage",
    "section.statistics.view",
    "section.students.edit",
    "section.students.verify",
    "section.students.view",
    "section.trial_registration.manage",
    "section.work_queue.view",
    "stream_forms.read",
    "student_profiles.read",
    "student_profiles.search",
    "subject_combination_rules.read",
    "university_profile.read"
  ],
  "STUDENT": [
    "admission_config.read_public",
    "admission_confirmation.accept_student",
    "admission_confirmation.decline_student",
    "admission_confirmation.view",
    "admission_fee.view",
    "admission_status.view",
    "allotment.result.view",
    "applications.create_own",
    "applications.documents.manage_own",
    "applications.read_own",
    "applications.submit_own",
    "applications.update_draft_own",
    "course_evaluations.preview",
    "defect_memo.respond_student",
    "defect_memo.view",
    "password.change",
    "payment.initiate",
    "payment.view_own",
    "preference.create",
    "preference.lock",
    "preference.submit",
    "preference.update",
    "preference.view",
    "profile.read",
    "profile.update",
    "rank_list.student.view",
    "student_profile.read_own",
    "student_profile.update_own"
  ],
  "SUPER_ADMIN": [
    "academic_streams.manage",
    "academic_streams.read",
    "academic_subjects.manage",
    "academic_subjects.read",
    "academic_years.activate",
    "academic_years.create",
    "academic_years.read",
    "academic_years.update",
    "admission_config.export",
    "admission_config.import",
    "admission_config.read_public",
    "admission_confirmation.accept_student",
    "admission_confirmation.decline_student",
    "admission_confirmation.view",
    "admission_context.switch",
    "admission_cycles.manage",
    "admission_cycles.read",
    "admission_fee.manage",
    "admission_fee.view",
    "admission_reports.view",
    "admission_status.view",
    "admission_types.manage",
    "admission_types.read",
    "affiliations.create",
    "affiliations.read",
    "affiliations.update",
    "affiliations.verify",
    "allotment.approve",
    "allotment.config.manage",
    "allotment.config.view",
    "allotment.export",
    "allotment.history.view",
    "allotment.publish",
    "allotment.result.view",
    "allotment.result.view_candidate_details",
    "allotment.round.manage",
    "allotment.run.cancel",
    "allotment.run.execute",
    "allotment.run.validate",
    "allotment.run.view",
    "allotment.trial.run",
    "allotment.vacancy.view",
    "applications.create_own",
    "applications.documents.manage_own",
    "applications.export",
    "applications.manage_workflow",
    "applications.read",
    "applications.read_own",
    "applications.search",
    "applications.submit_own",
    "applications.update_draft_own",
    "applications.view_audit",
    "applications.view_documents",
    "applications.view_sensitive_claims",
    "audit_logs.read",
    "board_stream_subjects.manage",
    "board_stream_subjects.read",
    "board_streams.manage",
    "board_streams.read",
    "college_course_offerings.create",
    "college_course_offerings.read",
    "college_course_offerings.update",
    "college_reporting.record",
    "college_reporting.view",
    "college_types.manage",
    "college_users.assign",
    "college.messages.manage",
    "college.rank_lists.view",
    "college.reports.export",
    "college.spot_admission.configure",
    "college.spot_admission.manage",
    "college.students.view",
    "college.tc.issue",
    "college.tc.view",
    "college.transfers.acknowledge",
    "college.transfers.manage",
    "college.transfers.view",
    "college.vacancy.view",
    "colleges.change_status",
    "colleges.create",
    "colleges.read",
    "colleges.update",
    "course_evaluations.export",
    "course_evaluations.preview",
    "course_evaluations.read",
    "course_evaluations.recalculate",
    "course_evaluations.run_batch",
    "course_evaluations.view_sensitive_inputs",
    "course_intakes.amend",
    "course_intakes.approve",
    "course_intakes.create",
    "course_intakes.read",
    "course_intakes.reject",
    "course_intakes.submit",
    "course_intakes.update",
    "course_intakes.verify",
    "courses.change_status",
    "courses.create",
    "courses.read",
    "courses.update",
    "dashboard.read",
    "defect_memo.create",
    "defect_memo.resolve",
    "defect_memo.respond_student",
    "defect_memo.reverify",
    "defect_memo.view",
    "document_verification.verify",
    "document_verification.view",
    "education_boards.change_status",
    "education_boards.create",
    "education_boards.read",
    "education_boards.update",
    "eligibility_profiles.read",
    "eligibility_profiles.update",
    "eligibility_rules.approve",
    "eligibility_rules.create",
    "eligibility_rules.publish",
    "eligibility_rules.read",
    "eligibility_rules.submit_approval",
    "eligibility_rules.test",
    "eligibility_rules.update",
    "examination_schemes.activate",
    "examination_schemes.approve",
    "examination_schemes.create",
    "examination_schemes.read",
    "examination_schemes.retire",
    "examination_schemes.submit",
    "examination_schemes.update",
    "grade_conversion_rules.manage",
    "grade_conversion_rules.read",
    "joining.cancel",
    "joining.convert_to_permanent",
    "joining.permanent",
    "joining.temporary",
    "management_types.manage",
    "master_data.export",
    "master_data.import",
    "password.change",
    "payment.export",
    "payment.initiate",
    "payment.reconcile",
    "payment.view_college_scope",
    "payment.view_own",
    "payment.view_university_scope",
    "permissions.read",
    "preference.create",
    "preference.lock",
    "preference.reopen",
    "preference.submit",
    "preference.update",
    "preference.view",
    "preference.view_admin",
    "profile.read",
    "profile.update",
    "programme_categories.manage",
    "programme_structures.manage",
    "programme_structures.read",
    "qualification_types.manage",
    "qualification_types.read",
    "rank_list.approve",
    "rank_list.correction.approve",
    "rank_list.correction.request",
    "rank_list.export",
    "rank_list.generate.official",
    "rank_list.generate.preview",
    "rank_list.policy.approve",
    "rank_list.policy.create",
    "rank_list.policy.publish",
    "rank_list.policy.submit",
    "rank_list.policy.update",
    "rank_list.policy.view",
    "rank_list.publish",
    "rank_list.reject",
    "rank_list.student.view",
    "rank_list.submit",
    "rank_list.validate",
    "rank_list.view",
    "rank_list.view_candidate_details",
    "ranking_policies.manage",
    "ranking_policies.publish",
    "ranking_policies.read",
    "reservation.additional_seats.manage",
    "reservation.category.manage",
    "reservation.conversion.manage",
    "reservation.policy.approve",
    "reservation.policy.create",
    "reservation.policy.publish",
    "reservation.policy.submit",
    "reservation.policy.update",
    "reservation.policy.view",
    "roles.assign_permissions",
    "roles.create",
    "roles.read",
    "roles.update",
    "seat_matrix.adjust.approve",
    "seat_matrix.adjust.request",
    "seat_matrix.approve",
    "seat_matrix.college.acknowledge",
    "seat_matrix.college.view",
    "seat_matrix.department.view",
    "seat_matrix.export",
    "seat_matrix.generate",
    "seat_matrix.publish",
    "seat_matrix.submit",
    "seat_matrix.validate",
    "seat_matrix.view",
    "section.corrections.process",
    "section.dashboard.view",
    "section.memos.approve",
    "section.memos.issue",
    "section.refunds.process",
    "section.refunds.view",
    "section.reports.export",
    "section.special_admissions.manage",
    "section.statistics.view",
    "section.students.edit",
    "section.students.verify",
    "section.students.view",
    "section.trial_registration.manage",
    "section.work_queue.view",
    "stream_forms.manage",
    "stream_forms.read",
    "student_profile.read_own",
    "student_profile.update_own",
    "student_profiles.export",
    "student_profiles.read",
    "student_profiles.search",
    "subject_combination_rules.manage",
    "subject_combination_rules.read",
    "system_settings.read",
    "system_settings.update",
    "university_profile.read",
    "university_profile.update",
    "users.activate",
    "users.create",
    "users.read",
    "users.update"
  ],
  "UNIVERSITY_ADMIN": [
    "academic_streams.manage",
    "academic_streams.read",
    "academic_subjects.manage",
    "academic_subjects.read",
    "academic_years.activate",
    "academic_years.create",
    "academic_years.read",
    "academic_years.update",
    "admission_config.export",
    "admission_config.import",
    "admission_config.read_public",
    "admission_confirmation.accept_student",
    "admission_confirmation.decline_student",
    "admission_confirmation.view",
    "admission_context.switch",
    "admission_cycles.manage",
    "admission_cycles.read",
    "admission_fee.manage",
    "admission_fee.view",
    "admission_reports.view",
    "admission_status.view",
    "admission_types.manage",
    "admission_types.read",
    "affiliations.create",
    "affiliations.read",
    "affiliations.update",
    "affiliations.verify",
    "allotment.approve",
    "allotment.config.manage",
    "allotment.config.view",
    "allotment.export",
    "allotment.history.view",
    "allotment.publish",
    "allotment.result.view",
    "allotment.result.view_candidate_details",
    "allotment.round.manage",
    "allotment.run.cancel",
    "allotment.run.execute",
    "allotment.run.validate",
    "allotment.run.view",
    "allotment.trial.run",
    "allotment.vacancy.view",
    "applications.export",
    "applications.manage_workflow",
    "applications.read",
    "applications.search",
    "applications.view_audit",
    "applications.view_documents",
    "applications.view_sensitive_claims",
    "board_stream_subjects.manage",
    "board_stream_subjects.read",
    "board_streams.manage",
    "board_streams.read",
    "college_course_offerings.create",
    "college_course_offerings.read",
    "college_course_offerings.update",
    "college_reporting.record",
    "college_reporting.view",
    "college_types.manage",
    "college_users.assign",
    "college.messages.manage",
    "college.rank_lists.view",
    "college.reports.export",
    "college.spot_admission.configure",
    "college.spot_admission.manage",
    "college.students.view",
    "college.tc.issue",
    "college.tc.view",
    "college.transfers.acknowledge",
    "college.transfers.manage",
    "college.transfers.view",
    "college.vacancy.view",
    "colleges.change_status",
    "colleges.create",
    "colleges.read",
    "colleges.update",
    "course_evaluations.export",
    "course_evaluations.preview",
    "course_evaluations.read",
    "course_evaluations.recalculate",
    "course_evaluations.run_batch",
    "course_evaluations.view_sensitive_inputs",
    "course_intakes.amend",
    "course_intakes.approve",
    "course_intakes.create",
    "course_intakes.read",
    "course_intakes.reject",
    "course_intakes.submit",
    "course_intakes.update",
    "course_intakes.verify",
    "courses.change_status",
    "courses.create",
    "courses.read",
    "courses.update",
    "dashboard.read",
    "defect_memo.create",
    "defect_memo.resolve",
    "defect_memo.respond_student",
    "defect_memo.reverify",
    "defect_memo.view",
    "document_verification.verify",
    "document_verification.view",
    "education_boards.change_status",
    "education_boards.create",
    "education_boards.read",
    "education_boards.update",
    "eligibility_profiles.read",
    "eligibility_profiles.update",
    "eligibility_rules.approve",
    "eligibility_rules.create",
    "eligibility_rules.publish",
    "eligibility_rules.read",
    "eligibility_rules.submit_approval",
    "eligibility_rules.test",
    "eligibility_rules.update",
    "examination_schemes.activate",
    "examination_schemes.approve",
    "examination_schemes.create",
    "examination_schemes.read",
    "examination_schemes.retire",
    "examination_schemes.submit",
    "examination_schemes.update",
    "grade_conversion_rules.manage",
    "grade_conversion_rules.read",
    "joining.cancel",
    "joining.convert_to_permanent",
    "joining.permanent",
    "joining.temporary",
    "management_types.manage",
    "master_data.export",
    "master_data.import",
    "password.change",
    "payment.export",
    "payment.initiate",
    "payment.reconcile",
    "payment.view_college_scope",
    "payment.view_own",
    "payment.view_university_scope",
    "permissions.read",
    "preference.create",
    "preference.lock",
    "preference.reopen",
    "preference.submit",
    "preference.update",
    "preference.view",
    "preference.view_admin",
    "profile.read",
    "profile.update",
    "programme_categories.manage",
    "programme_structures.manage",
    "programme_structures.read",
    "qualification_types.manage",
    "qualification_types.read",
    "rank_list.approve",
    "rank_list.correction.approve",
    "rank_list.correction.request",
    "rank_list.export",
    "rank_list.generate.official",
    "rank_list.generate.preview",
    "rank_list.policy.approve",
    "rank_list.policy.create",
    "rank_list.policy.publish",
    "rank_list.policy.submit",
    "rank_list.policy.update",
    "rank_list.policy.view",
    "rank_list.publish",
    "rank_list.reject",
    "rank_list.student.view",
    "rank_list.submit",
    "rank_list.validate",
    "rank_list.view",
    "rank_list.view_candidate_details",
    "ranking_policies.manage",
    "ranking_policies.publish",
    "ranking_policies.read",
    "reservation.additional_seats.manage",
    "reservation.category.manage",
    "reservation.conversion.manage",
    "reservation.policy.approve",
    "reservation.policy.create",
    "reservation.policy.publish",
    "reservation.policy.submit",
    "reservation.policy.update",
    "reservation.policy.view",
    "roles.read",
    "seat_matrix.adjust.approve",
    "seat_matrix.adjust.request",
    "seat_matrix.approve",
    "seat_matrix.college.acknowledge",
    "seat_matrix.college.view",
    "seat_matrix.department.view",
    "seat_matrix.export",
    "seat_matrix.generate",
    "seat_matrix.publish",
    "seat_matrix.submit",
    "seat_matrix.validate",
    "seat_matrix.view",
    "section.corrections.process",
    "section.dashboard.view",
    "section.memos.approve",
    "section.memos.issue",
    "section.refunds.process",
    "section.refunds.view",
    "section.reports.export",
    "section.special_admissions.manage",
    "section.statistics.view",
    "section.students.edit",
    "section.students.verify",
    "section.students.view",
    "section.trial_registration.manage",
    "section.work_queue.view",
    "stream_forms.manage",
    "stream_forms.read",
    "student_profiles.export",
    "student_profiles.read",
    "student_profiles.search",
    "subject_combination_rules.manage",
    "subject_combination_rules.read",
    "system_settings.read",
    "system_settings.update",
    "university_profile.read",
    "university_profile.update",
    "users.activate",
    "users.create",
    "users.read",
    "users.update"
  ]
};

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // 1. Seed Roles
    for (const role of ROLES) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM roles WHERE code = :code LIMIT 1',
        { replacements: { code: role.code } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('roles', [
          {
            public_id: crypto.randomUUID(),
            ...role,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    // 2. Seed Permissions
    for (const perm of PERMISSIONS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM permissions WHERE code = :code LIMIT 1',
        { replacements: { code: perm.code } },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert('permissions', [
          {
            public_id: crypto.randomUUID(),
            ...perm,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    // 3. Assign Permissions to Roles
    const [roleRows] = await queryInterface.sequelize.query('SELECT id, code FROM roles');
    const [permRows] = await queryInterface.sequelize.query('SELECT id, code FROM permissions');
    const roleMap = new Map(roleRows.map((r) => [r.code, r.id]));
    const permMap = new Map(permRows.map((p) => [p.code, p.id]));

    for (const [roleCode, permCodes] of Object.entries(ROLE_PERMISSION_CODES)) {
      const roleId = roleMap.get(roleCode);
      if (!roleId) continue;

      for (const permCode of permCodes) {
        const permId = permMap.get(permCode);
        if (!permId) continue;

        const [existing] = await queryInterface.sequelize.query(
          'SELECT id FROM role_permissions WHERE role_id = :roleId AND permission_id = :permId LIMIT 1',
          { replacements: { roleId, permId } },
        );
        if (existing.length === 0) {
          await queryInterface.bulkInsert('role_permissions', [
            { role_id: roleId, permission_id: permId, assigned_at: now },
          ]);
        }
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('role_permissions', null, {});
    await queryInterface.bulkDelete('permissions', null, {});
    await queryInterface.bulkDelete('roles', null, {});
  },
};
