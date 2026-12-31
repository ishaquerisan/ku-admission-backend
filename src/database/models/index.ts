import { User } from '../../modules/users/models/user.model';
import { UserRole } from '../../modules/users/models/user-role.model';
import { StaffPermission } from '../../modules/users/models/staff-permission.model';
import { Role } from '../../modules/roles/models/role.model';
import { RolePermission } from '../../modules/roles/models/role-permission.model';
import { Permission } from '../../modules/permissions/models/permission.model';
import { AcademicYear } from '../../modules/academic-years/models/academic-year.model';
import { SystemSetting } from '../../modules/system-settings/models/system-setting.model';
import { RefreshSession } from '../../modules/auth/models/refresh-session.model';
import { PasswordResetToken } from '../../modules/auth/models/password-reset-token.model';
import { AuditLog } from '../../modules/audit-logs/models/audit-log.model';

// Level 2 models
import { UniversityProfile } from '../../modules/universities/models/university-profile.model';
import { CollegeType } from '../../modules/colleges/models/college-type.model';
import { ManagementType } from '../../modules/colleges/models/management-type.model';
import { MinorityType } from '../../modules/colleges/models/minority-type.model';
import { College } from '../../modules/colleges/models/college.model';
import { CollegeAdmissionRoute } from '../../modules/colleges/models/college-admission-route.model';
import { UserCollegeAssignment } from '../../modules/colleges/models/user-college-assignment.model';
import { ProgrammeCategory } from '../../modules/courses/models/programme-category.model';
import { Course } from '../../modules/courses/models/course.model';
import { CourseEligibilityProfile } from '../../modules/courses/models/course-eligibility-profile.model';
import { Affiliation } from '../../modules/affiliations/models/affiliation.model';
import { CollegeCourse } from '../../modules/college-courses/models/college-course.model';
import { CollegeCourseOffering } from '../../modules/college-courses/models/college-course-offering.model';
import { CourseIntake } from '../../modules/course-intakes/models/course-intake.model';

// Level 3 models
import { EducationBoard } from '../../modules/education-boards/models/education-board.model';
import { ExaminationScheme } from '../../modules/education-boards/models/examination-scheme.model';
import { AcademicStream } from '../../modules/academic-streams/models/academic-stream.model';
import { AcademicSubject } from '../../modules/subjects/models/academic-subject.model';
import { BoardStream } from '../../modules/board-stream-mappings/models/board-stream.model';
import { BoardStreamSubject } from '../../modules/board-stream-mappings/models/board-stream-subject.model';
import { SubjectCombinationRule } from '../../modules/board-stream-mappings/models/subject-combination-rule.model';
import { SubjectCombinationRuleItem } from '../../modules/board-stream-mappings/models/subject-combination-rule-item.model';
import { GradeConversionRule } from '../../modules/grade-conversions/models/grade-conversion-rule.model';

// Level 4 models
import { StudentContactVerification } from '../../modules/auth/models/student-contact-verification.model';
import { StudentProfile } from '../../modules/student-profiles/models/student-profile.model';
import { StudentAddress } from '../../modules/student-profiles/models/student-address.model';
import { ApplicationWindowConfig } from '../../modules/applications/models/application-window-config.model';
import { Application } from '../../modules/applications/models/application.model';
import { ApplicationAcademicRecord } from '../../modules/applications/models/application-academic-record.model';
import { ApplicationSubjectMark } from '../../modules/applications/models/application-subject-mark.model';
import { ApplicationClaim } from '../../modules/applications/models/application-claim.model';
import { ApplicationDocument } from '../../modules/applications/models/application-document.model';
import { ApplicationDeclaration } from '../../modules/applications/models/application-declaration.model';
import { ApplicationStatusHistory } from '../../modules/applications/models/application-status-history.model';
import { StudentNotification } from '../../modules/applications/models/student-notification.model';
import { ReservationCategory } from '../../modules/applications/models/reservation-category.model';
import { ApplicationOptionPreference } from '../../modules/applications/models/application-option-preference.model';
import { ApplicationPayment } from '../../modules/applications/models/application-payment.model';

// Level 5 models
import { CalculationRuleSet } from '../../modules/eligibility-index/models/calculation-rule-set.model';
import { ProgrammeEligibilityRule } from '../../modules/eligibility-index/models/programme-eligibility-rule.model';
import { BoardCalculationRule } from '../../modules/eligibility-index/models/board-calculation-rule.model';
import { ProgrammeIndexRule } from '../../modules/eligibility-index/models/programme-index-rule.model';
import { WeightageRule } from '../../modules/eligibility-index/models/weightage-rule.model';
import { AttemptDeductionRule } from '../../modules/eligibility-index/models/attempt-deduction-rule.model';
import { CalculationRuleApproval } from '../../modules/eligibility-index/models/calculation-rule-approval.model';
import { ApplicationCourseEvaluation } from '../../modules/eligibility-index/models/application-course-evaluation.model';
import { CalculationBatch } from '../../modules/eligibility-index/models/calculation-batch.model';
import { CourseEligibilityRule } from '../../modules/eligibility-index/models/course-eligibility-rule.model';
import { CourseEligibilityCondition } from '../../modules/eligibility-index/models/course-eligibility-condition.model';
import { CourseIndexRule } from '../../modules/eligibility-index/models/course-index-rule.model';
import { CourseIndexComponent } from '../../modules/eligibility-index/models/course-index-component.model';
// Level 5.5 models
import { AdmissionType } from '../../modules/admissions-platform/models/admission-type.model';
import { ProgrammeStructure } from '../../modules/admissions-platform/models/programme-structure.model';
import { AdmissionCycle } from '../../modules/admissions-platform/models/admission-cycle.model';
import { UserAdmissionTypeAssignment } from '../../modules/admissions-platform/models/user-admission-type-assignment.model';
import { QualificationType } from '../../modules/admissions-platform/models/qualification-type.model';
import { StreamFormConfiguration } from '../../modules/admissions-platform/models/stream-form-configuration.model';
import { StreamRankingPolicy } from '../../modules/admissions-platform/models/stream-ranking-policy.model';
// Level 6 models
import { ReservationPolicySet } from '../../modules/reservation-seat-matrix/models/reservation-policy-set.model';
import { ReservationPolicyVersion } from '../../modules/reservation-seat-matrix/models/reservation-policy-version.model';
import { ReservationPolicyApplicability } from '../../modules/reservation-seat-matrix/models/reservation-policy-applicability.model';
import { ReservationPolicyPool } from '../../modules/reservation-seat-matrix/models/reservation-policy-pool.model';
import { ReservationPoolAllocation } from '../../modules/reservation-seat-matrix/models/reservation-pool-allocation.model';
import { ReservationConversionRule } from '../../modules/reservation-seat-matrix/models/reservation-conversion-rule.model';
import { AdditionalSeatRule } from '../../modules/reservation-seat-matrix/models/additional-seat-rule.model';
import { SeatMatrixBatch } from '../../modules/reservation-seat-matrix/models/seat-matrix-batch.model';
import { SeatMatrix } from '../../modules/reservation-seat-matrix/models/seat-matrix.model';
import { SeatMatrixDetail } from '../../modules/reservation-seat-matrix/models/seat-matrix-detail.model';
import { SeatMatrixAdjustment } from '../../modules/reservation-seat-matrix/models/seat-matrix-adjustment.model';
import { SeatMatrixStatusHistory } from '../../modules/reservation-seat-matrix/models/seat-matrix-status-history.model';
import { SeatMatrixAcknowledgement } from '../../modules/reservation-seat-matrix/models/seat-matrix-acknowledgement.model';
// Level 7 models
import { RankListPolicySet } from '../../modules/rank-lists/models/rank-list-policy-set.model';
import { RankListPolicyVersion } from '../../modules/rank-lists/models/rank-list-policy-version.model';
import { RankListPolicyCategory } from '../../modules/rank-lists/models/rank-list-policy-category.model';
import { RankListTieBreakRule } from '../../modules/rank-lists/models/rank-list-tie-break-rule.model';
import { RankListBatch } from '../../modules/rank-lists/models/rank-list-batch.model';
import { RankList } from '../../modules/rank-lists/models/rank-list.model';
import { RankListEntry } from '../../modules/rank-lists/models/rank-list-entry.model';
import { RankListExclusion } from '../../modules/rank-lists/models/rank-list-exclusion.model';
import { RankListPublication } from '../../modules/rank-lists/models/rank-list-publication.model';
import { RankListAdjustmentRequest } from '../../modules/rank-lists/models/rank-list-adjustment-request.model';
import { RankListStatusHistory } from '../../modules/rank-lists/models/rank-list-status-history.model';
// Level 8 models
import { PreferenceListVersion } from '../../modules/allotment/models/preference-list-version.model';
import { StudentPreferenceEntry } from '../../modules/allotment/models/student-preference-entry.model';
import { AllotmentPolicyVersion } from '../../modules/allotment/models/allotment-policy-version.model';
import { AllotmentRound } from '../../modules/allotment/models/allotment-round.model';
import { AllotmentRun } from '../../modules/allotment/models/allotment-run.model';
import { AllotmentRunPhase } from '../../modules/allotment/models/allotment-run-phase.model';
import { AllotmentResult } from '../../modules/allotment/models/allotment-result.model';
import { StudentAllotment } from '../../modules/allotment/models/student-allotment.model';
import { SeatPoolMovement } from '../../modules/allotment/models/seat-pool-movement.model';
import { AllotmentPublication } from '../../modules/allotment/models/allotment-publication.model';
// Level 9 models
import { AdmissionFeeSchedule } from '../../modules/admission-confirmation/models/admission-fee-schedule.model';
import { AdmissionFeeComponent } from '../../modules/admission-confirmation/models/admission-fee-component.model';
import { AdmissionConfirmation } from '../../modules/admission-confirmation/models/admission-confirmation.model';
import { StudentFeeAssessment } from '../../modules/admission-confirmation/models/student-fee-assessment.model';
import { AdmissionPaymentTransaction } from '../../modules/admission-confirmation/models/admission-payment-transaction.model';
import { AdmissionPaymentReceipt } from '../../modules/admission-confirmation/models/admission-payment-receipt.model';
import { StudentDocumentVerification } from '../../modules/admission-confirmation/models/student-document-verification.model';
import { DefectMemo } from '../../modules/admission-confirmation/models/defect-memo.model';
import { DefectMemoResponse } from '../../modules/admission-confirmation/models/defect-memo-response.model';
import { StudentJoiningEvent } from '../../modules/admission-confirmation/models/student-joining-event.model';
import { AdmissionStatusHistory } from '../../modules/admission-confirmation/models/admission-status-history.model';
// Level 10 — College Operations, Verification, Vacancy, Spot Admissions, TC & Section Messaging
import { StudentTransfer } from '../../modules/college-operations/models/student-transfer.model';
import { TransferCertificate } from '../../modules/college-operations/models/transfer-certificate.model';
import { SpotAdmissionSession } from '../../modules/college-operations/models/spot-admission-session.model';
import { SpotAdmissionAllocation } from '../../modules/college-operations/models/spot-admission-allocation.model';
import { CollegeSectionConversation } from '../../modules/college-operations/models/college-section-conversation.model';
import { CollegeSectionMessage } from '../../modules/college-operations/models/college-section-message.model';
// Level 11 — Section Administration & Special Admission Routes
import { SectionProfileVerification } from '../../modules/section-admin/models/section-profile-verification.model';
import { StudentCorrectionRequest } from '../../modules/section-admin/models/student-correction-request.model';
import { AdmissionRefundRequest } from '../../modules/section-admin/models/admission-refund-request.model';
import { TrialRegistration } from '../../modules/section-admin/models/trial-registration.model';
import { SectionAdmissionMemo } from '../../modules/section-admin/models/section-admission-memo.model';
import { SpecialAdmissionRoute } from '../../modules/section-admin/models/special-admission-route.model';
import { SpecialRouteApplication } from '../../modules/section-admin/models/special-route-application.model';
// Level 12 — Post-Third Allotment Completion, Quota Proposals, Final Register & Exam-Ready Dataset
import { PostAllotmentCloseout } from '../../modules/post-allotment/models/post-allotment-closeout.model';
import { CollegeQuotaProposal } from '../../modules/post-allotment/models/college-quota-proposal.model';
import { FinalCollegeSubmission } from '../../modules/post-allotment/models/final-college-submission.model';
import { FinalAdmissionDataset } from '../../modules/post-allotment/models/final-admission-dataset.model';
import { FinalJoinedStudentRecord } from '../../modules/post-allotment/models/final-joined-student-record.model';
import { PostLockAmendment } from '../../modules/post-allotment/models/post-lock-amendment.model';
import { ExamHandoffBatch } from '../../modules/post-allotment/models/exam-handoff-batch.model';

export const ALL_MODELS = [
  // Level 1
  User,
  Role,
  Permission,
  UserRole,
  StaffPermission,
  RolePermission,
  AcademicYear,
  SystemSetting,
  RefreshSession,
  PasswordResetToken,
  AuditLog,
  // Level 2
  UniversityProfile,
  CollegeType,
  ManagementType,
  MinorityType,
  College,
  CollegeAdmissionRoute,
  UserCollegeAssignment,
  ProgrammeCategory,
  Course,
  CourseEligibilityProfile,
  Affiliation,
  CollegeCourse,
  CollegeCourseOffering,
  CourseIntake,
  // Level 3
  EducationBoard,
  ExaminationScheme,
  AcademicStream,
  AcademicSubject,
  BoardStream,
  BoardStreamSubject,
  SubjectCombinationRule,
  SubjectCombinationRuleItem,
  GradeConversionRule,
  // Level 4
  StudentContactVerification,
  StudentProfile,
  StudentAddress,
  ApplicationWindowConfig,
  Application,
  ApplicationAcademicRecord,
  ApplicationSubjectMark,
  ApplicationClaim,
  ApplicationDocument,
  ApplicationDeclaration,
  ApplicationStatusHistory,
  StudentNotification,
  ReservationCategory,
  ApplicationOptionPreference,
  ApplicationPayment,
  // Level 5
  CalculationRuleSet,
  ProgrammeEligibilityRule,
  BoardCalculationRule,
  ProgrammeIndexRule,
  WeightageRule,
  AttemptDeductionRule,
  CalculationRuleApproval,
  ApplicationCourseEvaluation,
  CalculationBatch,
  CourseEligibilityRule,
  CourseEligibilityCondition,
  CourseIndexRule,
  CourseIndexComponent,
  // Level 5.5
  AdmissionType,
  ProgrammeStructure,
  AdmissionCycle,
  UserAdmissionTypeAssignment,
  QualificationType,
  StreamFormConfiguration,
  StreamRankingPolicy,
  // Level 6
  ReservationPolicySet,
  ReservationPolicyVersion,
  ReservationPolicyApplicability,
  ReservationPolicyPool,
  ReservationPoolAllocation,
  ReservationConversionRule,
  AdditionalSeatRule,
  SeatMatrixBatch,
  SeatMatrix,
  SeatMatrixDetail,
  SeatMatrixAdjustment,
  SeatMatrixStatusHistory,
  SeatMatrixAcknowledgement,
  // Level 7
  RankListPolicySet,
  RankListPolicyVersion,
  RankListPolicyCategory,
  RankListTieBreakRule,
  RankListBatch,
  RankList,
  RankListEntry,
  RankListExclusion,
  RankListPublication,
  RankListAdjustmentRequest,
  RankListStatusHistory,
  // Level 8
  PreferenceListVersion,
  StudentPreferenceEntry,
  AllotmentPolicyVersion,
  AllotmentRound,
  AllotmentRun,
  AllotmentRunPhase,
  AllotmentResult,
  StudentAllotment,
  SeatPoolMovement,
  AllotmentPublication,
  // Level 9
  AdmissionFeeSchedule,
  AdmissionFeeComponent,
  AdmissionConfirmation,
  StudentFeeAssessment,
  AdmissionPaymentTransaction,
  AdmissionPaymentReceipt,
  StudentDocumentVerification,
  DefectMemo,
  DefectMemoResponse,
  StudentJoiningEvent,
  AdmissionStatusHistory,
  // Level 10
  StudentTransfer,
  TransferCertificate,
  SpotAdmissionSession,
  SpotAdmissionAllocation,
  CollegeSectionConversation,
  CollegeSectionMessage,
  // Level 11
  SectionProfileVerification,
  StudentCorrectionRequest,
  AdmissionRefundRequest,
  TrialRegistration,
  SectionAdmissionMemo,
  SpecialAdmissionRoute,
  SpecialRouteApplication,
  // Level 12
  PostAllotmentCloseout,
  CollegeQuotaProposal,
  FinalCollegeSubmission,
  FinalAdmissionDataset,
  FinalJoinedStudentRecord,
  PostLockAmendment,
  ExamHandoffBatch,
];
