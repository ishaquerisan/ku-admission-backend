import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { AllotmentRoundType } from '../models/allotment.enums';

export class SaveStudentPreferencesDto {
  @IsString()
  applicationPublicId: string;

  @IsString()
  admissionCyclePublicId: string;

  @IsArray()
  @IsString({ each: true })
  offeringPublicIds: string[];
}

export class ReorderPreferencesDto {
  @IsArray()
  @IsString({ each: true })
  offeringPublicIds: string[];
}

export class ReopenPreferenceDto {
  @IsString()
  reason: string;
}

export class CreateAllotmentPolicyDto {
  @IsString()
  @MaxLength(200)
  policyName: string;

  @IsOptional()
  @IsBoolean()
  includeReservedInGeneral?: boolean;

  @IsOptional()
  @IsBoolean()
  allowCategoryUpgrades?: boolean;

  @IsOptional()
  @IsBoolean()
  allowOpenUpgrades?: boolean;

  @IsOptional()
  @IsBoolean()
  freezeFirstPreference?: boolean;

  @IsOptional()
  @IsBoolean()
  requireLockedPreferences?: boolean;

  @IsOptional()
  @IsBoolean()
  enableConversionInRound?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categoryProcessingOrder?: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  maxReconciliationIterations?: number;
}

export class CreateAllotmentRoundDto {
  @IsInt()
  @Min(1)
  roundNumber: number;

  @IsString()
  @MaxLength(60)
  roundCode: string;

  @IsString()
  @MaxLength(180)
  roundName: string;

  @IsOptional()
  @IsEnum(AllotmentRoundType)
  roundType?: AllotmentRoundType;

  @IsOptional()
  @IsBoolean()
  allowPreferenceEdit?: boolean;

  @IsOptional()
  @IsBoolean()
  allowUpgrades?: boolean;

  @IsOptional()
  @IsBoolean()
  enableVacancyConversion?: boolean;
}

export class ExecuteAllotmentRunDto {
  @IsOptional()
  @IsString()
  policyVersionPublicId?: string;

  @IsOptional()
  @IsString()
  rankListBatchPublicId?: string;

  @IsOptional()
  @IsBoolean()
  useCurrentSeatMatrixAsVacancy?: boolean;
}

export class AllotmentActionRemarksDto {
  @IsOptional()
  @IsString()
  remarks?: string;
}
