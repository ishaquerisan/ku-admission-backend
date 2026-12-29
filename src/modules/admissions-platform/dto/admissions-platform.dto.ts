import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  AdmissionCycleStatus,
  DurationUnit,
  QualificationLevel,
  QualificationResultFormat,
  RankingGrouping,
  RankingScoreSource,
} from '../models/admissions-platform.enums';
import { RoundingMode } from '../../eligibility-index/models/eligibility-index.enums';

export class CreateAdmissionTypeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  code: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  enabledModules?: string[];
}

export class UpdateAdmissionTypeDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  enabledModules?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateProgrammeStructureDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  code: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(1)
  @Max(20)
  durationValue: number;

  @IsEnum(DurationUnit)
  durationUnit: DurationUnit;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  levelOrAward?: string;
}

export class CreateAdmissionCycleDto {
  @IsString()
  @IsNotEmpty()
  admissionTypePublicId: string;

  @IsString()
  @IsNotEmpty()
  academicYearPublicId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  code: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString()
  applicationStartsAt?: string;

  @IsOptional()
  @IsDateString()
  applicationEndsAt?: string;
}

export class UpdateAdmissionCycleStatusDto {
  @IsEnum(AdmissionCycleStatus)
  status: AdmissionCycleStatus;
}

export class SetUserAdmissionTypesDto {
  @IsArray()
  @IsString({ each: true })
  admissionTypePublicIds: string[];

  @IsOptional()
  @IsBoolean()
  canManage?: boolean;
}

export class CreateQualificationTypeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsEnum(QualificationLevel)
  level: QualificationLevel;

  @IsEnum(QualificationResultFormat)
  resultFormat: QualificationResultFormat;

  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateStreamRankingPolicyDto {
  @IsString()
  @IsNotEmpty()
  admissionTypePublicId: string;

  @IsOptional()
  @IsString()
  admissionCyclePublicId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  policyCode: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(RankingScoreSource)
  rankingScoreSource: RankingScoreSource;

  @IsEnum(RankingGrouping)
  rankingGrouping: RankingGrouping;

  @IsOptional()
  @IsBoolean()
  applyWeightage?: boolean;

  @IsOptional()
  @IsBoolean()
  applyAttemptDeduction?: boolean;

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
  @IsString({ each: true })
  tieBreakSequence?: string[];

  @IsOptional()
  @IsObject()
  policyConfig?: Record<string, unknown>;
}
