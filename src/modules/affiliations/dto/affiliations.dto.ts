import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { AffiliationVerificationStatus } from '../models/affiliation.model';

export class CreateAffiliationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  collegePublicId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @ApiProperty({ example: 'Kannur University Syndicate' })
  @IsString()
  @IsNotEmpty()
  authority: string;

  @ApiProperty({ example: 'ACAD/AFF/2026/1042' })
  @IsString()
  @IsNotEmpty()
  referenceNumber: string;

  @ApiProperty({ example: '2026-04-15' })
  @IsDateString()
  approvalDate: string;

  @ApiProperty({ example: '2026-06-01' })
  @IsDateString()
  validFrom: string;

  @ApiProperty({ example: '2027-05-31' })
  @IsDateString()
  validTo: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  documentReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateAffiliationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  authority?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  referenceNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  approvalDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  validFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  validTo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  documentReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class VerifyAffiliationDto {
  @ApiProperty({ enum: [AffiliationVerificationStatus.VERIFIED, AffiliationVerificationStatus.REJECTED] })
  @IsEnum(AffiliationVerificationStatus)
  verificationStatus: AffiliationVerificationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class QueryAffiliationsDto {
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
  collegePublicId?: string;

  @IsOptional()
  @IsEnum(AffiliationVerificationStatus)
  verificationStatus?: AffiliationVerificationStatus;
}
