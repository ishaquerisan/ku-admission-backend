import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  CourseIndexRuleStatus,
  IndexComponentOperation,
  IndexComponentStatus,
  IndexComponentType,
} from '../models/course-index.enums';
import { RoundingMode } from '../models/eligibility-index.enums';

export class IndexComponentInputDto {
  @IsEnum(IndexComponentType)
  componentType: IndexComponentType;

  @IsOptional()
  @IsString()
  subjectPublicId?: string | null;

  @IsOptional()
  @IsInt()
  subjectId?: number | null;

  @IsOptional()
  @IsEnum(IndexComponentOperation)
  operation?: IndexComponentOperation;

  @IsOptional()
  @IsNumber()
  multiplier?: number | null;

  @IsOptional()
  @IsNumber()
  percentage?: number | null;

  @IsOptional()
  @IsNumber()
  fixedValue?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  sequence?: number;

  @IsOptional()
  @IsObject()
  configuration?: Record<string, unknown> | null;

  @IsOptional()
  @IsEnum(IndexComponentStatus)
  status?: IndexComponentStatus;
}

export class CreateCourseIndexRuleDto {
  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsInt()
  courseId?: number;

  @IsOptional()
  @IsString()
  boardPublicId?: string | null;

  @IsOptional()
  @IsInt()
  boardId?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  qualificationName?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  ruleName: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  precisionScale?: number;

  @IsOptional()
  @IsEnum(RoundingMode)
  roundingMode?: RoundingMode;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IndexComponentInputDto)
  components?: IndexComponentInputDto[];
}

export class UpdateCourseIndexRuleDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  ruleName?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  qualificationName?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  precisionScale?: number;

  @IsOptional()
  @IsEnum(RoundingMode)
  roundingMode?: RoundingMode;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IndexComponentInputDto)
  components?: IndexComponentInputDto[];
}

export class QueryCourseIndexRulesDto {
  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  courseId?: number;

  @IsOptional()
  @IsString()
  boardPublicId?: string;

  @IsOptional()
  @IsEnum(CourseIndexRuleStatus)
  status?: CourseIndexRuleStatus;
}

export class SampleIndexSubjectDto {
  @IsOptional()
  @IsString()
  subjectPublicId?: string;

  @IsString()
  subjectCode: string;

  @IsString()
  subjectName: string;

  @IsNumber()
  @Min(1)
  maximumMarks: number;

  @IsNumber()
  @Min(0)
  obtainedMarks: number;
}

export class SampleWeightageClaimDto {
  @IsString()
  claimCode: string;

  @IsBoolean()
  hasDocument: boolean;
}

export class PreviewIndexRuleDto {
  @IsInt()
  @Min(1)
  attemptCount: number;

  @IsBoolean()
  isBettermentExam: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SampleIndexSubjectDto)
  subjectMarks: SampleIndexSubjectDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SampleWeightageClaimDto)
  weightageClaims?: SampleWeightageClaimDto[];
}

export class StudentIndexPreviewDto {
  @IsString()
  @IsNotEmpty()
  applicationPublicId: string;

  @IsString()
  @IsNotEmpty()
  coursePublicId: string;
}

export class GenerateThreeStepIndexDto {
  @IsString()
  @IsNotEmpty()
  academicYearPublicId: string;

  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsString()
  collegePublicId?: string;

  @IsOptional()
  @IsBoolean()
  normalizeOtherBoardsTo1200?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  activityBonusMarks?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  exServicemenBonusMarks?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  locationBonusMarks?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  deductionPerAttempt?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(200)
  maximumAttemptDeduction?: number;

  @IsOptional()
  @IsBoolean()
  excludeBetterment?: boolean;
}
