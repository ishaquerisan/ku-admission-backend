import { Injectable } from '@nestjs/common';
import {
  AdmissionPaymentStatus,
  AllotmentResponseStatus,
  CollegeReportingStatus,
  JoiningStatus,
  OverallDocumentVerificationStatus,
} from './models/admission-confirmation.enums';

export interface AdmissionDimensionsInput {
  responseStatus: AllotmentResponseStatus;
  paymentStatus: AdmissionPaymentStatus;
  reportingStatus: CollegeReportingStatus;
  documentVerificationStatus: OverallDocumentVerificationStatus;
  joiningStatus: JoiningStatus;
}

/**
 * Pure backend state derivation engine.
 * Payment, document verification, reporting, and joining remain strictly independent;
 * overall admission status is derived deterministically from these 5 dimensions.
 */
@Injectable()
export class AdmissionStatusService {
  deriveOverallStatus(d: AdmissionDimensionsInput): string {
    if (d.responseStatus === AllotmentResponseStatus.DECLINED) return 'CANCELLED';
    if (d.responseStatus === AllotmentResponseStatus.EXPIRED) return 'EXPIRED';
    if (d.joiningStatus === JoiningStatus.JOINING_CANCELLED) return 'CANCELLED';
    if (d.documentVerificationStatus === OverallDocumentVerificationStatus.REJECTED) {
      return 'REJECTED';
    }
    if (d.joiningStatus === JoiningStatus.PERMANENTLY_JOINED) return 'ADMISSION_CONFIRMED';
    if (d.joiningStatus === JoiningStatus.TEMPORARILY_JOINED) return 'TEMPORARILY_JOINED';
    if (d.documentVerificationStatus === OverallDocumentVerificationStatus.DEFECT_ISSUED) {
      return 'DEFECT_MEMO_ISSUED';
    }
    if (d.documentVerificationStatus === OverallDocumentVerificationStatus.VERIFIED) {
      return 'AWAITING_JOINING';
    }
    if (d.reportingStatus === CollegeReportingStatus.REPORTED) {
      return 'DOCUMENT_VERIFICATION_PENDING';
    }
    if (
      d.paymentStatus === AdmissionPaymentStatus.SUCCESS ||
      d.paymentStatus === AdmissionPaymentStatus.NOT_REQUIRED
    ) {
      return 'AWAITING_COLLEGE_REPORTING';
    }
    if (
      d.paymentStatus === AdmissionPaymentStatus.INITIATED ||
      d.paymentStatus === AdmissionPaymentStatus.PENDING ||
      d.paymentStatus === AdmissionPaymentStatus.RECONCILIATION_REQUIRED
    ) {
      return 'PAYMENT_PENDING';
    }
    if (d.responseStatus === AllotmentResponseStatus.ACCEPTED) {
      return 'AWAITING_PAYMENT';
    }
    return 'AWAITING_STUDENT_ACCEPTANCE';
  }

  /**
   * Checks mandatory conditions before allowing PERMANENT joining.
   */
  validatePermanentJoiningEligibility(
    d: AdmissionDimensionsInput,
    unresolvedBlockingDefectCount: number,
  ): string[] {
    const errors: string[] = [];
    if (
      d.responseStatus === AllotmentResponseStatus.DECLINED ||
      d.responseStatus === AllotmentResponseStatus.EXPIRED
    ) {
      errors.push(`Allotment is ${d.responseStatus} and cannot proceed to permanent joining.`);
    }
    if (
      d.paymentStatus !== AdmissionPaymentStatus.SUCCESS &&
      d.paymentStatus !== AdmissionPaymentStatus.NOT_REQUIRED
    ) {
      errors.push(
        `University admission fee is not verified (current payment status: ${d.paymentStatus}).`,
      );
    }
    if (d.reportingStatus !== CollegeReportingStatus.REPORTED) {
      errors.push('Physical college reporting has not been recorded.');
    }
    if (d.documentVerificationStatus !== OverallDocumentVerificationStatus.VERIFIED) {
      errors.push(
        `Original document verification is not complete (current status: ${d.documentVerificationStatus}).`,
      );
    }
    if (unresolvedBlockingDefectCount > 0) {
      errors.push(
        `${unresolvedBlockingDefectCount} blocking defect memo(s) remain unresolved.`,
      );
    }
    if (d.joiningStatus === JoiningStatus.PERMANENTLY_JOINED) {
      errors.push('Student is already permanently joined.');
    }
    return errors;
  }

  /**
   * Checks mandatory conditions before allowing TEMPORARY joining.
   */
  validateTemporaryJoiningEligibility(d: AdmissionDimensionsInput): string[] {
    const errors: string[] = [];
    if (
      d.responseStatus === AllotmentResponseStatus.DECLINED ||
      d.responseStatus === AllotmentResponseStatus.EXPIRED
    ) {
      errors.push(`Allotment is ${d.responseStatus} and cannot proceed to temporary joining.`);
    }
    if (
      d.paymentStatus !== AdmissionPaymentStatus.SUCCESS &&
      d.paymentStatus !== AdmissionPaymentStatus.NOT_REQUIRED
    ) {
      errors.push(
        `University admission fee must be verified or exempt before temporary joining (status: ${d.paymentStatus}).`,
      );
    }
    if (d.reportingStatus !== CollegeReportingStatus.REPORTED) {
      errors.push('Physical college reporting must be recorded before temporary joining.');
    }
    if (d.joiningStatus === JoiningStatus.PERMANENTLY_JOINED) {
      errors.push('Student is already permanently joined.');
    }
    return errors;
  }
}
