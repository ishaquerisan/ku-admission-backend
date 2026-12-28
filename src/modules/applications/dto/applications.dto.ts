import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApplicationWindowStatus } from '../models/application-window-config.model';
import { ApplicationPaymentStatus, ApplicationStatus } from '../models/application.model';
import { QualifyingResultStatus } from '../models/application-academic-record.model';
import { ApplicationClaimStatus, ApplicationClaimType } from '../models/application-claim.model';
import { AddressType } from '../../student-profiles/models/student-address.model';
import { PaymentMethodType } from '../models/application-payment.model';

export class UpsertApplicationWindowDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  academicYearPublicId: string;

  @ApiProperty({ example: 'CAP_FYUGP' })
  @IsString()
  @IsNotEmpty()
  applicationRouteCode: string;

  @ApiProperty({ example: 'Centralised Allotment Process (FYUGP)' })
  @IsString()
  @IsNotEmpty()
  routeName: string;

  @ApiProperty()
  @IsDateString()
  opensAt: string;

  @ApiProperty()
  @IsDateString()
  closesAt: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  lateSubmissionClosesAt?: string;

  @ApiProperty({ enum: ApplicationWindowStatus })
  @IsEnum(ApplicationWindowStatus)
  status: ApplicationWindowStatus;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  allowNewApplications?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  allowDraftEditsAfterClose?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  allowSubmissionsAfterClose?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  paymentRequired?: boolean;

  @ApiPropertyOptional({ default: 'v1.0' })
  @IsOptional()
  @IsString()
  declarationVersion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  declarationText?: string;
}

export class CreateApplicationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  academicYearPublicId: string;

  @ApiProperty({ example: 'CAP_FYUGP' })
  @IsString()
  @IsNotEmpty()
  applicationRouteCode: string;

  @ApiPropertyOptional({ default: 'PRIMARY' })
  @IsOptional()
  @IsString()
  applicationVariantCode?: string;
}

export class SaveAcademicRecordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  boardPublicId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  schemePublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  boardStreamPublicId?: string;

  @ApiProperty({ example: 'Higher Secondary (Plus Two)' })
  @IsString()
  @IsNotEmpty()
  qualifyingExamName: string;

  @ApiProperty({ example: 'REG202612345' })
  @IsString()
  @IsNotEmpty()
  registerNumber: string;

  @ApiProperty({ example: 2026 })
  @Type(() => Number)
  @IsInt()
  @Min(1980)
  @Max(2100)
  passingYear: number;

  @ApiProperty({ enum: QualifyingResultStatus, default: QualifyingResultStatus.PASSED })
  @IsEnum(QualifyingResultStatus)
  resultStatus: QualifyingResultStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  institutionName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  institutionDistrict?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  attemptCount?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isBettermentExam?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gradeOrResult?: string;

  @ApiPropertyOptional({ description: 'Optimistic lock version' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  expectedVersion?: number;
}

export class SubjectMarkEntryDto {
  @ApiProperty({ description: 'Public ID of Level 3 BoardStreamSubject mapping' })
  @IsString()
  @IsNotEmpty()
  boardStreamSubjectPublicId: string;

  @ApiPropertyOptional({ description: 'Obtained theory marks (when applicable)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  theoryObtained?: number | null;

  @ApiPropertyOptional({ description: 'Obtained practical marks (when applicable)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  practicalObtained?: number | null;

  @ApiPropertyOptional({ description: 'Obtained internal marks (when applicable)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  internalObtained?: number | null;

  @ApiPropertyOptional({ description: 'Total obtained marks (server validates against DB maximum)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  obtainedMarks?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gradeValue?: string | null;
}

export class SaveSubjectMarksDto {
  @ApiProperty({ type: [SubjectMarkEntryDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubjectMarkEntryDto)
  marks: SubjectMarkEntryDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  expectedVersion?: number;
}

export class ApplicationClaimInputDto {
  @ApiProperty({ enum: ApplicationClaimType })
  @IsEnum(ApplicationClaimType)
  claimType: ApplicationClaimType;

  @ApiProperty({ example: 'EWS' })
  @IsString()
  @IsNotEmpty()
  claimCode: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  certificateNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  issuingAuthority?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  validUntil?: string;
}

export class SaveApplicationClaimsDto {
  @ApiProperty({ type: [ApplicationClaimInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApplicationClaimInputDto)
  claims: ApplicationClaimInputDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  expectedVersion?: number;
}

export class ApplicationOptionItemDto {
  @ApiProperty({ description: 'Public ID of college_courses entry' })
  @IsString()
  @IsNotEmpty()
  collegeCoursePublicId: string;
}

export class SaveApplicationOptionsDto {
  @ApiProperty({ type: [ApplicationOptionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApplicationOptionItemDto)
  options: ApplicationOptionItemDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  expectedVersion?: number;
}

export class SubmitApplicationDto {
  @ApiProperty()
  @IsBoolean()
  declarationAccepted: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  expectedVersion?: number;
}

export class DummyPayApplicationDto {
  @ApiProperty({ enum: PaymentMethodType, example: PaymentMethodType.UPI })
  @IsEnum(PaymentMethodType)
  paymentMethod: PaymentMethodType;

  @ApiPropertyOptional({
    example: 'student@okaxis',
    description: 'Optional UPI ID, bank name, or masked card label',
  })
  @IsOptional()
  @IsString()
  paymentChannelDetail?: string;
}

export class QueryAdminApplicationsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  academicYearPublicId?: string;

  @IsOptional()
  @IsString()
  applicationRouteCode?: string;

  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;
}

export class AdminUpdatePersonalDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsString()
  nationality?: string;

  @IsOptional()
  @IsString()
  placeOfBirth?: string;

  @IsOptional()
  @IsString()
  alternateMobile?: string;

  @IsOptional()
  @IsString()
  guardianName?: string;

  @IsOptional()
  @IsString()
  guardianMobile?: string;
}

export class AdminUpdateAcademicRecordDto {
  @IsOptional()
  @IsString()
  qualifyingExamName?: string;

  @IsOptional()
  @IsString()
  registerNumber?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  passingYear?: number;

  @IsOptional()
  @IsEnum(QualifyingResultStatus)
  resultStatus?: QualifyingResultStatus;

  @IsOptional()
  @IsString()
  institutionName?: string;

  @IsOptional()
  @IsString()
  institutionDistrict?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  attemptCount?: number;

  @IsOptional()
  @IsBoolean()
  isBettermentExam?: boolean;
}

export class AdminUpdateSubjectMarkItemDto {
  @IsString()
  @IsNotEmpty()
  subjectCode: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  obtainedMarks: number;
}

export class AdminUpdateAddressItemDto {
  @IsEnum(AddressType)
  addressType: AddressType;

  @IsString()
  @IsNotEmpty()
  addressLine1: string;

  @IsOptional()
  @IsString()
  addressLine2?: string;

  @IsOptional()
  @IsString()
  locality?: string;

  @IsOptional()
  @IsString()
  postOffice?: string;

  @IsString()
  @IsNotEmpty()
  pinCode: string;

  @IsString()
  @IsNotEmpty()
  district: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  countryCode?: string;
}

export class AdminUpdateClaimItemDto {
  @IsEnum(ApplicationClaimType)
  claimType: ApplicationClaimType;

  @IsString()
  @IsNotEmpty()
  claimCode: string;

  @IsOptional()
  @IsString()
  certificateNumber?: string;

  @IsOptional()
  @IsString()
  issuingAuthority?: string;

  @IsOptional()
  @IsString()
  issueDate?: string;

  @IsOptional()
  @IsString()
  validUntil?: string;

  @IsOptional()
  @IsEnum(ApplicationClaimStatus)
  status?: ApplicationClaimStatus;
}

export class AdminUpdateOptionItemDto {
  @IsString()
  @IsNotEmpty()
  collegeCoursePublicId: string;
}

export class AdminUpdateApplicationDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => AdminUpdatePersonalDto)
  personal?: AdminUpdatePersonalDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminUpdateAddressItemDto)
  addresses?: AdminUpdateAddressItemDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => AdminUpdateAcademicRecordDto)
  academicRecord?: AdminUpdateAcademicRecordDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminUpdateSubjectMarkItemDto)
  subjectMarks?: AdminUpdateSubjectMarkItemDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminUpdateClaimItemDto)
  claims?: AdminUpdateClaimItemDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminUpdateOptionItemDto)
  options?: AdminUpdateOptionItemDto[];

  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @IsOptional()
  @IsEnum(ApplicationPaymentStatus)
  paymentStatus?: ApplicationPaymentStatus;

  @IsOptional()
  @IsString()
  editNote?: string;
}
