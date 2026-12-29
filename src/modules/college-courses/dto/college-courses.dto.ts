import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  OfferingApprovalStatus,
  OfferingStatus,
} from '../models/college-course-offering.model';

export class CreateCollegeCourseOfferingDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  collegePublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  coursePublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  academicYearPublicId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  collegeProgrammeCode?: string;

  @ApiPropertyOptional({ enum: OfferingStatus, default: OfferingStatus.DRAFT })
  @IsOptional()
  @IsEnum(OfferingStatus)
  offeringStatus?: OfferingStatus;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  capParticipation?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isSelfFinancing?: boolean;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sanctionedSeats?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  affiliationRequired?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  affiliationPublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateCollegeCourseOfferingDto {
  @ApiPropertyOptional({ enum: OfferingStatus })
  @IsOptional()
  @IsEnum(OfferingStatus)
  offeringStatus?: OfferingStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  capParticipation?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isSelfFinancing?: boolean;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sanctionedSeats?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  affiliationRequired?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  affiliationPublicId?: string;

  @ApiPropertyOptional({ enum: OfferingApprovalStatus })
  @IsOptional()
  @IsEnum(OfferingApprovalStatus)
  approvalStatus?: OfferingApprovalStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class QueryCollegeCourseOfferingsDto {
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
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsString()
  academicYearPublicId?: string;

  @IsOptional()
  @IsEnum(OfferingStatus)
  offeringStatus?: OfferingStatus;

  @IsOptional()
  @IsEnum(OfferingApprovalStatus)
  approvalStatus?: OfferingApprovalStatus;

  @IsOptional()
  @IsString()
  capParticipation?: string;
}
