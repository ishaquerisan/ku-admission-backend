import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  CorrectionRequestStatus,
  RefundProcessingMode,
  RefundRequestStatus,
  SectionMemoType,
  SectionVerificationOutcome,
  SpecialRouteApplicationStatus,
  SpecialRouteCategory,
  SpecialRouteStatus,
} from '../models/section-admin.enums';

export class VerifyStudentProfileDto {
  @ApiProperty({ example: 'PERSONAL_IDENTITY' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fieldOrSection: string;

  @ApiProperty({ enum: SectionVerificationOutcome })
  @IsEnum(SectionVerificationOutcome)
  outcome: SectionVerificationOutcome;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  evidenceReference?: string;
}

export class ControlledEditStudentProfileDto {
  @ApiProperty({
    description: 'Allowlisted profile field name (fullName, dateOfBirth, gender, nationality, placeOfBirth, alternateMobile, guardianName, guardianMobile)',
  })
  @IsString()
  @IsNotEmpty()
  fieldName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  newValue: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  affectsEligibilityOrIndex?: boolean;
}

export class CreateCorrectionRequestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  applicationPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fieldName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  requestedValue: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  explanation: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  evidenceReference?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  affectsEligibilityOrIndex?: boolean;
}

export class DecideCorrectionRequestDto {
  @ApiProperty({
    enum: [
      CorrectionRequestStatus.APPROVED,
      CorrectionRequestStatus.REJECTED,
      CorrectionRequestStatus.MORE_INFO_REQUIRED,
    ],
  })
  @IsEnum([
    CorrectionRequestStatus.APPROVED,
    CorrectionRequestStatus.REJECTED,
    CorrectionRequestStatus.MORE_INFO_REQUIRED,
  ])
  decision:
    | CorrectionRequestStatus.APPROVED
    | CorrectionRequestStatus.REJECTED
    | CorrectionRequestStatus.MORE_INFO_REQUIRED;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;
}

export class CreateRefundRequestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  paymentTransactionPublicId: string;

  @ApiProperty({ example: '1500.00' })
  @IsNumberString()
  requestedAmountInr: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  policyReference?: string;

  @ApiPropertyOptional({ enum: RefundProcessingMode, default: RefundProcessingMode.MANUAL_FINANCE })
  @IsOptional()
  @IsEnum(RefundProcessingMode)
  processingMode?: RefundProcessingMode;
}

export class ReviewRefundRequestDto {
  @ApiProperty({
    enum: [
      RefundRequestStatus.APPROVED,
      RefundRequestStatus.REJECTED,
      RefundRequestStatus.CLARIFICATION_REQUIRED,
      RefundRequestStatus.INITIATED,
      RefundRequestStatus.RECONCILED_SUCCESS,
      RefundRequestStatus.FAILED,
    ],
  })
  @IsEnum([
    RefundRequestStatus.APPROVED,
    RefundRequestStatus.REJECTED,
    RefundRequestStatus.CLARIFICATION_REQUIRED,
    RefundRequestStatus.INITIATED,
    RefundRequestStatus.RECONCILED_SUCCESS,
    RefundRequestStatus.FAILED,
  ])
  status: RefundRequestStatus;

  @ApiPropertyOptional({ example: '1500.00' })
  @IsOptional()
  @IsNumberString()
  approvedAmountInr?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  financeOrGatewayReference?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;
}

export class CreateTrialRegistrationDto {
  @ApiProperty({ example: 'Trial Candidate 01' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  candidateName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @ApiProperty({ type: Object })
  @IsObject()
  samplePayload: Record<string, unknown>;
}

export class CreateSectionMemoDto {
  @ApiProperty({ enum: SectionMemoType })
  @IsEnum(SectionMemoType)
  memoType: SectionMemoType;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  applicationPublicId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  collegePublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  policyOrderReference: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  conditionsText?: string;

  @ApiProperty()
  @IsDateString()
  validUntil: string;
}

export class StudentSubmitReconsiderDto {
  @ApiPropertyOptional({
    example: 'PAYMENT_NOT_COMPLETED',
    description: 'Reason category for missing previous allotment',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  missedReasonCategory?: string;

  @ApiProperty({
    example: 'Could not complete fee payment before the deadline due to bank network error.',
  })
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class DecideSectionMemoDto {
  @ApiProperty({ enum: ['APPROVE_AND_ISSUE', 'REJECT', 'REVOKE'] })
  @IsEnum(['APPROVE_AND_ISSUE', 'REJECT', 'REVOKE'])
  action: 'APPROVE_AND_ISSUE' | 'REJECT' | 'REVOKE';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;
}

export class CreateSpecialRouteDto {
  @ApiProperty({ example: 'UG-SPORTS-2026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  routeCode: string;

  @ApiProperty({ example: 'UG Sports Quota Admission' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  routeName: string;

  @ApiProperty({ enum: SpecialRouteCategory })
  @IsEnum(SpecialRouteCategory)
  routeCategory: SpecialRouteCategory;

  @ApiProperty({ example: 'KU/PROSPECTUS/2026/SPORTS-CL-9' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  policyOrderReference: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  seatPoolCode?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isAdditionalOverIntake?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  participatesInCentralAllotment?: boolean;

  @ApiProperty({ example: 'UG Admission Section' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  responsibleSection: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  rulesConfig?: Record<string, unknown>;

  @ApiPropertyOptional({ enum: SpecialRouteStatus, default: SpecialRouteStatus.ACTIVE })
  @IsOptional()
  @IsEnum(SpecialRouteStatus)
  status?: SpecialRouteStatus;
}

export class CreateSpecialRouteApplicationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  applicationPublicId: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  claimDetails?: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  evidenceReference?: string;
}

export class EvaluateSpecialRouteApplicationDto {
  @ApiProperty({ enum: SpecialRouteApplicationStatus })
  @IsEnum(SpecialRouteApplicationStatus)
  status: SpecialRouteApplicationStatus;

  @ApiPropertyOptional({ example: '42.5000' })
  @IsOptional()
  @IsNumberString()
  evaluatedScore?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;
}

export class StudentPayCorrectionFeeDto {
  @ApiProperty({ enum: ['UPI', 'NET_BANKING', 'DEBIT_CARD', 'CREDIT_CARD'] })
  @IsEnum(['UPI', 'NET_BANKING', 'DEBIT_CARD', 'CREDIT_CARD'])
  paymentMethod: 'UPI' | 'NET_BANKING' | 'DEBIT_CARD' | 'CREDIT_CARD';

  @ApiPropertyOptional({ example: 'student@sbi' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  paymentChannelDetail?: string;
}

export class StudentSubmitProfileCorrectionDto {
  @ApiProperty({ example: 'fullName' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fieldName: string;

  @ApiProperty({ example: 'Corrected Student Name' })
  @IsString()
  @IsNotEmpty()
  requestedValue: string;

  @ApiProperty({ example: 'Spelling mismatch with SSLC / Plus Two certificate.' })
  @IsString()
  @IsNotEmpty()
  explanation: string;

  @ApiPropertyOptional({ example: 'SSLC Reg No. 123456' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  evidenceReference?: string;
}

export class StudentSubmitRefundDto {
  @ApiProperty({
    enum: ['APPLICATION_FEE', 'CORRECTION_FEE', 'UNIVERSITY_ADMISSION_FEE'],
  })
  @IsEnum(['APPLICATION_FEE', 'CORRECTION_FEE', 'UNIVERSITY_ADMISSION_FEE'])
  paymentSourceType:
    | 'APPLICATION_FEE'
    | 'CORRECTION_FEE'
    | 'UNIVERSITY_ADMISSION_FEE';

  @ApiProperty({ description: 'Public ID of the paid payment transaction' })
  @IsString()
  @IsNotEmpty()
  paymentPublicId: string;

  @ApiProperty({ example: '500.00' })
  @IsNumberString()
  requestedAmountInr: string;

  @ApiProperty({ example: 'Duplicate payment / withdrawing admission.' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiProperty({ example: 'Risan K' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  bankAccountHolder: string;

  @ApiProperty({ example: 'State Bank of India' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  bankName: string;

  @ApiProperty({ example: '30123456789' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  bankAccountNumber: string;

  @ApiProperty({ example: 'SBIN0001234' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  bankIfscCode: string;

  @ApiPropertyOptional({ example: 'Kannur Main Branch' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  bankBranch?: string;
}
