import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  CopyMatchResult,
  FeeCollectorType,
  PerDocumentVerificationStatus,
} from '../models/admission-confirmation.enums';

export class FeeComponentInputDto {
  @IsString()
  @MaxLength(60)
  componentCode: string;

  @IsString()
  @MaxLength(180)
  componentName: string;

  @IsOptional()
  @IsEnum(FeeCollectorType)
  collectedBy?: FeeCollectorType;

  @IsNumber()
  @Min(0)
  amountInr: number;

  @IsOptional()
  @IsBoolean()
  isRefundable?: boolean;

  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;
}

export class CreateFeeScheduleDto {
  @IsString()
  admissionCyclePublicId: string;

  @IsString()
  @MaxLength(60)
  scheduleCode: string;

  @IsString()
  @MaxLength(200)
  scheduleName: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  categoryScope?: string;

  @IsOptional()
  @IsString()
  paymentDeadline?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FeeComponentInputDto)
  components: FeeComponentInputDto[];
}

export class StudentAllotmentDecisionDto {
  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsBoolean()
  declarationAccepted?: boolean;
}

export class SbiCallbackDto {
  @IsString()
  merchantId: string;

  @IsString()
  merchantOrderNo: string;

  @IsString()
  sbiTransactionRef: string;

  @IsString()
  amountInr: string;

  @IsString()
  currency: string;

  @IsString()
  gatewayStatus: string;

  @IsString()
  signature: string;
}

export class DummyUniversityPaymentDto {
  @IsOptional()
  @IsString()
  @MaxLength(32)
  paymentMethod?: 'UPI' | 'NET_BANKING' | 'DEBIT_CARD' | 'CREDIT_CARD';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  paymentChannelDetail?: string;
}

export class RecordReportingDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  reportingMethod?: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}

export class RecordDocumentVerificationDto {
  @IsString()
  @MaxLength(80)
  documentCode: string;

  @IsString()
  @MaxLength(180)
  documentName: string;

  @IsBoolean()
  originalInspected: boolean;

  @IsEnum(CopyMatchResult)
  copyMatchesOriginal: CopyMatchResult;

  @IsEnum(PerDocumentVerificationStatus)
  verificationStatus: PerDocumentVerificationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  defectReasonCode?: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}

export class IssueDefectMemoDto {
  @IsString()
  @MaxLength(80)
  documentCode: string;

  @IsString()
  defectReason: string;

  @IsString()
  requiredCorrectiveAction: string;

  @IsOptional()
  @IsString()
  responseDeadline?: string;

  @IsOptional()
  @IsBoolean()
  isBlockingJoining?: boolean;
}

export class RespondDefectMemoDto {
  @IsString()
  responseText: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  correctedDocumentRef?: string;
}

export class ResolveDefectMemoDto {
  @IsOptional()
  @IsString()
  resolutionRemarks?: string;

  @IsOptional()
  @IsBoolean()
  reAdmitToSameCollege?: boolean;
}

export class RecordJoiningDto {
  @IsOptional()
  @IsString()
  pendingConditions?: string;

  @IsOptional()
  @IsString()
  provisionalDeadline?: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
