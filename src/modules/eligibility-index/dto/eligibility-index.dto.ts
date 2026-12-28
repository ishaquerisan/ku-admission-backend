import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { RoundingMode, RuleSetStatus } from '../models/calculation-rule-set.model';
import { BaseTotalMethod } from '../models/board-calculation-rule.model';
import { SubjectAdjustmentMethod } from '../models/programme-index-rule.model';

export class CreateRuleSetDto {
  @IsOptional()
  @IsInt()
  academicYearId?: number;

  @IsOptional()
  @IsString()
  academicYearPublicId?: string;

  @IsString()
  @MaxLength(60)
  ruleSetCode: string;

  @IsString()
  @MaxLength(180)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  versionNumber?: number;

  @IsOptional()
  @IsString()
  effectiveFrom?: string;

  @IsOptional()
  @IsString()
  effectiveTo?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  precisionScale?: number;

  @IsOptional()
  @IsEnum(RoundingMode)
  roundingMode?: RoundingMode;

  @IsOptional()
  @IsBoolean()
  allowStudentPreview?: boolean;
}

export class UpdateRuleSetDto {
  @IsOptional()
  @IsString()
  @MaxLength(180)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  effectiveFrom?: string;

  @IsOptional()
  @IsString()
  effectiveTo?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  precisionScale?: number;

  @IsOptional()
  @IsEnum(RoundingMode)
  roundingMode?: RoundingMode;

  @IsOptional()
  @IsBoolean()
  allowStudentPreview?: boolean;
}

export class RuleSetActionRemarksDto {
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpsertEligibilityRuleDto {
  @IsInt()
  courseId: number;

  @IsString()
  @MaxLength(60)
  ruleCode: string;

  @IsString()
  @MaxLength(180)
  ruleName: string;

  @IsOptional()
  @IsInt()
  requiredStreamId?: number | null;

  @IsOptional()
  @IsBoolean()
  passRequired?: boolean;

  @IsOptional()
  @IsNumber()
  minimumTotalMarks?: number | null;

  @IsOptional()
  @IsNumber()
  minimumPercentage?: number | null;

  @IsOptional()
  @IsArray()
  categoryRelaxationConfig?: Array<{
    claimCode: string;
    passMinimumOnly?: boolean;
    percentageRelaxation?: number;
  }>;

  @IsOptional()
  @IsArray()
  requiredSubjectsConfig?: Array<{
    subjectCodes: string[];
    minimumMarks?: number;
    minimumPercentage?: number;
    label?: string;
  }>;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  officialReference?: string;

  @IsOptional()
  @IsEnum(['ACTIVE', 'PENDING_CONFIRMATION', 'INACTIVE'])
  status?: 'ACTIVE' | 'PENDING_CONFIRMATION' | 'INACTIVE';
}

export class UpsertBoardRuleDto {
  @IsInt()
  educationBoardId: number;

  @IsOptional()
  @IsInt()
  examinationSchemeId?: number | null;

  @IsString()
  @MaxLength(60)
  ruleCode: string;

  @IsEnum(BaseTotalMethod)
  baseTotalMethod: BaseTotalMethod;

  @IsOptional()
  @IsNumber()
  normalizationTarget?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  precisionScale?: number;

  @IsOptional()
  @IsEnum(RoundingMode)
  roundingMode?: RoundingMode;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  officialReference?: string;
}

export class IndexOperandDto {
  @IsString()
  roleCode: string;

  @IsArray()
  @IsString({ each: true })
  subjectCodes: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fallbackSubjectCodes?: string[];

  @IsEnum(['RAW', 'PERCENTAGE_MULTIPLIER', 'RAW_MULTIPLIER'])
  operator: 'RAW' | 'PERCENTAGE_MULTIPLIER' | 'RAW_MULTIPLIER';

  @IsNumber()
  factor: number;

  @IsOptional()
  @IsBoolean()
  required?: boolean;
}

export class UpsertProgrammeIndexRuleDto {
  @IsInt()
  courseId: number;

  @IsOptional()
  @IsInt()
  educationBoardId?: number | null;

  @IsOptional()
  @IsInt()
  examinationSchemeId?: number | null;

  @IsString()
  @MaxLength(60)
  ruleCode: string;

  @IsString()
  @MaxLength(255)
  formulaLabel: string;

  @IsEnum(SubjectAdjustmentMethod)
  subjectAdjustmentMethod: SubjectAdjustmentMethod;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IndexOperandDto)
  subjectOperandsJson?: IndexOperandDto[];

  @IsOptional()
  @IsInt()
  priority?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  officialReference?: string;
}

export class UpsertWeightageRuleDto {
  @IsString()
  @MaxLength(60)
  claimCode: string;

  @IsString()
  @MaxLength(150)
  name: string;

  @IsNumber()
  bonusMarks: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  combinationGroup?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxInGroup?: number;

  @IsOptional()
  @IsBoolean()
  evidenceRequired?: boolean;

  @IsOptional()
  @IsEnum(['RANKING_ONLY', 'ELIGIBILITY_AND_RANKING'])
  eligibilityEffect?: 'RANKING_ONLY' | 'ELIGIBILITY_AND_RANKING';

  @IsOptional()
  @IsInt()
  priority?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  officialReference?: string;
}

export class UpsertAttemptDeductionRuleDto {
  @IsNumber()
  @Min(0)
  deductionPerAttempt: number;

  @IsNumber()
  @Min(0)
  maximumDeduction: number;

  @IsOptional()
  @IsBoolean()
  firstAttemptFree?: boolean;

  @IsOptional()
  @IsBoolean()
  excludeBetterment?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  officialReference?: string;
}

export class SimulateSubjectMarkDto {
  @IsString()
  subjectCode: string;

  @IsString()
  subjectName: string;

  @IsOptional()
  @IsBoolean()
  isLanguage?: boolean;

  @IsNumber()
  @Min(1)
  maximumMarks: number;

  @IsNumber()
  @Min(0)
  obtainedMarks: number;
}

export class SimulateClaimDto {
  @IsString()
  claimType: string;

  @IsString()
  claimCode: string;

  @IsBoolean()
  isClaimed: boolean;

  @IsBoolean()
  hasDocument: boolean;
}

export class SimulateRuleSetDto {
  @IsOptional()
  @IsInt()
  courseId?: number;

  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsInt()
  boardId?: number;

  @IsOptional()
  @IsString()
  boardPublicId?: string;

  @IsOptional()
  @IsInt()
  schemeId?: number | null;

  @IsOptional()
  @IsInt()
  streamId?: number | null;

  @IsString()
  resultStatus: string;

  @IsInt()
  @Min(1)
  attemptCount: number;

  @IsBoolean()
  isBettermentExam: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SimulateSubjectMarkDto)
  subjectMarks: SimulateSubjectMarkDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SimulateClaimDto)
  claims?: SimulateClaimDto[];
}

export class RunBatchEvaluationDto {
  @IsOptional()
  @IsInt()
  academicYearId?: number;

  @IsOptional()
  @IsString()
  academicYearPublicId?: string;

  @IsOptional()
  @IsInt()
  courseId?: number;

  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsString()
  ruleSetPublicId?: string;
}

export class RecalculateEvaluationDto {
  @IsString()
  @MaxLength(500)
  reason: string;
}

export class QueryRuleSetsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  academicYearId?: number;

  @IsOptional()
  @IsEnum(RuleSetStatus)
  status?: RuleSetStatus;
}

export class QueryEvaluationsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  academicYearId?: number;

  @IsOptional()
  @IsString()
  academicYearPublicId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  courseId?: number;

  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsString()
  collegePublicId?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  eligibilityStatus?: string;

  @IsOptional()
  @IsString()
  calculationStatus?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  currentOnly?: boolean;
}
