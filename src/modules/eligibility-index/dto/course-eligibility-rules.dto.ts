import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ConditionStatus,
  CourseEligibilityRuleStatus,
  EligibilityConditionOperator,
  EligibilityConditionType,
} from '../models/course-eligibility.enums';

export class EligibilityConditionInputDto {
  @IsInt()
  @Min(1)
  conditionGroup: number;

  @IsEnum(EligibilityConditionType)
  conditionType: EligibilityConditionType;

  @IsEnum(EligibilityConditionOperator)
  operator: EligibilityConditionOperator;

  @IsOptional()
  @IsString()
  subjectPublicId?: string | null;

  @IsOptional()
  @IsInt()
  subjectId?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  expectedValue?: string | null;

  @IsOptional()
  @IsObject()
  configuration?: Record<string, unknown> | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  sequence?: number;

  @IsOptional()
  @IsEnum(ConditionStatus)
  status?: ConditionStatus;
}

export class CreateCourseEligibilityRuleDto {
  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsInt()
  courseId?: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  ruleName: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EligibilityConditionInputDto)
  conditions?: EligibilityConditionInputDto[];
}

export class UpdateCourseEligibilityRuleDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  ruleName?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EligibilityConditionInputDto)
  conditions?: EligibilityConditionInputDto[];
}

export class QueryCourseEligibilityRulesDto {
  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  courseId?: number;

  @IsOptional()
  @IsEnum(CourseEligibilityRuleStatus)
  status?: CourseEligibilityRuleStatus;
}

export class StudentSubjectMarkLookupDto {
  @IsString()
  @IsNotEmpty()
  boardStreamSubjectPublicId: string;

  @IsNumber()
  @Min(0)
  obtainedMarks: number;
}

export class FindEligibleCoursesDto {
  @IsOptional()
  @IsString()
  applicationPublicId?: string;

  @IsOptional()
  @IsString()
  boardPublicId?: string;

  @IsOptional()
  @IsString()
  boardStreamPublicId?: string;

  @IsOptional()
  @IsString()
  qualification?: string;

  @IsOptional()
  @IsString()
  resultStatus?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StudentSubjectMarkLookupDto)
  subjectMarks?: StudentSubjectMarkLookupDto[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  reservationClaims?: string[];
}
