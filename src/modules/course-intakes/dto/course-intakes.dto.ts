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
import { CourseIntakeStatus } from '../models/course-intake.model';

export class CreateCourseIntakeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  offeringPublicId: string;

  @ApiProperty({ example: 40 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sanctionedIntake: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  approvedAdditionalIntake?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  approvalReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  approvalDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  additionalIntakeReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateCourseIntakeDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sanctionedIntake?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  approvedAdditionalIntake?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  approvalReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  approvalDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  additionalIntakeReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class IntakeDecisionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  approvalReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  approvalDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class AmendCourseIntakeDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sanctionedIntake: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  approvedAdditionalIntake?: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  approvalReference: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  approvalDate?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  remarks: string;
}

export class QueryCourseIntakesDto {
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
  academicYearPublicId?: string;

  @IsOptional()
  @IsString()
  collegePublicId?: string;

  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsEnum(CourseIntakeStatus)
  status?: CourseIntakeStatus;
}
