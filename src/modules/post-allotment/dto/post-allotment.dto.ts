import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ExamHandoffFormat } from '../models/post-allotment.enums';

export class ConfirmCloseoutDto {
  @ApiPropertyOptional({ description: 'Public ID of the configured final central allotment round.' })
  @IsOptional()
  @IsString()
  finalRoundPublicId?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class CreateQuotaProposalDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  courseOfferingPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  applicationPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  poolCode: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryCode?: string;

  @ApiPropertyOptional({ default: 'REGULAR' })
  @IsOptional()
  @IsString()
  seatType?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  policyOrderReference: string;

  @ApiProperty()
  @IsBoolean()
  studentConsentRecorded: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  evidenceReference?: string;
}

export class DecideQuotaProposalDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'] })
  @IsEnum(['APPROVE', 'REJECT'])
  action: 'APPROVE' | 'REJECT';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;
}

export class SubmitFinalCollegeRegisterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class ReviewFinalCollegeRegisterDto {
  @ApiProperty({ enum: ['SECTION_APPROVED', 'RETURNED_WITH_DISCREPANCIES'] })
  @IsEnum(['SECTION_APPROVED', 'RETURNED_WITH_DISCREPANCIES'])
  decision: 'SECTION_APPROVED' | 'RETURNED_WITH_DISCREPANCIES';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;
}

export class ApproveOrLockDatasetDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  approvalReference: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class CreatePostLockAmendmentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  joinedRecordPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fieldName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  newValue: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class DecidePostLockAmendmentDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'] })
  @IsEnum(['APPROVE', 'REJECT'])
  action: 'APPROVE' | 'REJECT';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;
}

export class ExportExamHandoffDto {
  @ApiProperty({ description: 'Unique idempotency key so repeated exports never create duplicate batches.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  idempotencyKey: string;

  @ApiPropertyOptional({ enum: ExamHandoffFormat, default: ExamHandoffFormat.JSON })
  @IsOptional()
  @IsEnum(ExamHandoffFormat)
  format?: ExamHandoffFormat;
}
