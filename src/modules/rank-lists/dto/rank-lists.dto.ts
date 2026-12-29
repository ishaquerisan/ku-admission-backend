import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import {
  FinalTiePolicy,
  NullHandling,
  RankingScope,
  RankListGenerationMode,
  RankListType,
  SortDirection,
  TieBreakFieldCode,
} from '../models/rank-lists.enums';

export class CreateRankListPolicySetDto {
  @IsString()
  @MaxLength(60)
  code: string;

  @IsString()
  @MaxLength(200)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  admissionTypePublicId?: string;
}

export class CreateRankListPolicyVersionDto {
  @IsOptional()
  @IsString()
  academicYearPublicId?: string;

  @IsOptional()
  @IsString()
  admissionCyclePublicId?: string;

  @IsOptional()
  @IsEnum(RankingScope)
  rankingScope?: RankingScope;

  @IsOptional()
  @IsBoolean()
  includeReservedInGeneral?: boolean;

  @IsOptional()
  @IsBoolean()
  requirePublishedSeatMatrix?: boolean;

  @IsOptional()
  @IsBoolean()
  allowProvisionalClaims?: boolean;

  @IsOptional()
  @IsEnum(FinalTiePolicy)
  finalTiePolicy?: FinalTiePolicy;

  @IsOptional()
  @IsBoolean()
  allowStudentSelfView?: boolean;

  @IsOptional()
  @IsBoolean()
  showScoreInPublicList?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceReference?: string;
}

export class UpdateRankListPolicyVersionDto {
  @IsOptional()
  @IsEnum(RankingScope)
  rankingScope?: RankingScope;

  @IsOptional()
  @IsBoolean()
  includeReservedInGeneral?: boolean;

  @IsOptional()
  @IsBoolean()
  requirePublishedSeatMatrix?: boolean;

  @IsOptional()
  @IsBoolean()
  allowProvisionalClaims?: boolean;

  @IsOptional()
  @IsEnum(FinalTiePolicy)
  finalTiePolicy?: FinalTiePolicy;

  @IsOptional()
  @IsBoolean()
  allowStudentSelfView?: boolean;

  @IsOptional()
  @IsBoolean()
  showScoreInPublicList?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceReference?: string;
}

export class AddPolicyCategoryListDto {
  @IsString()
  categoryPublicId: string;

  @IsString()
  @MaxLength(60)
  listCode: string;

  @IsString()
  @MaxLength(180)
  listName: string;

  @IsOptional()
  @IsEnum(RankListType)
  listType?: RankListType;

  @IsOptional()
  @IsBoolean()
  requireVerifiedClaim?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  displayOrder?: number;
}

export class AddTieBreakRuleDto {
  @IsInt()
  @Min(1)
  sequence: number;

  @IsEnum(TieBreakFieldCode)
  fieldCode: TieBreakFieldCode;

  @IsEnum(SortDirection)
  sortDirection: SortDirection;

  @IsOptional()
  @IsEnum(NullHandling)
  nullHandling?: NullHandling;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceReference?: string;
}

export class GenerateRankListBatchDto {
  @IsString()
  policyVersionPublicId: string;

  @IsOptional()
  @IsEnum(RankListGenerationMode)
  generationMode?: RankListGenerationMode;

  @IsOptional()
  @IsString()
  coursePublicId?: string;
}

export class RankListActionRemarksDto {
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class RequestRankCorrectionDto {
  @IsString()
  @MaxLength(60)
  requestType: string;

  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  supportingReference?: string;
}

export class DecideRankCorrectionDto {
  @IsOptional()
  @IsString()
  decisionNote?: string;
}
