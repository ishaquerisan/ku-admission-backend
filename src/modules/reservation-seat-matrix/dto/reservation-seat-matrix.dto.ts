import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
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
  AdditionalSeatBasis,
  AdditionalSeatUnitScope,
  AllocationMethod,
  AllocationPercentageBase,
  PolicyScopeLevel,
  PoolCalculationBase,
  PoolSeatScope,
  PoolType,
  ReservationCategoryType,
  SeatMatrixAcknowledgementAction,
  SeatMatrixGenerationMode,
  SeatRoundingMethod,
  SeatType,
} from '../models/reservation-seat-matrix.enums';

export class CreateReservationCategoryDto {
  @IsString()
  @MaxLength(40)
  code: string;

  @IsString()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  rankListName?: string;

  @IsOptional()
  @IsString()
  parentPublicId?: string;

  @IsOptional()
  @IsEnum(ReservationCategoryType)
  categoryType?: ReservationCategoryType;

  @IsOptional()
  @IsEnum(SeatType)
  seatTypeDefault?: SeatType;

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsString()
  description?: string;
}

export class CreatePolicySetDto {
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

  @IsOptional()
  @IsEnum(PolicyScopeLevel)
  scopeLevel?: PolicyScopeLevel;
}

export class CreatePolicyVersionDto {
  @IsString()
  academicYearPublicId: string;

  @IsOptional()
  @IsString()
  admissionCyclePublicId?: string;

  @IsOptional()
  @IsEnum(SeatRoundingMethod)
  roundingMethod?: SeatRoundingMethod;

  @IsOptional()
  @IsObject()
  roundingConfig?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  effectiveFrom?: string;

  @IsOptional()
  @IsString()
  effectiveTo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceDocumentRef?: string;

  @IsOptional()
  @IsString()
  policyNotes?: string;
}

export class UpdatePolicyVersionDto {
  @IsOptional()
  @IsEnum(SeatRoundingMethod)
  roundingMethod?: SeatRoundingMethod;

  @IsOptional()
  @IsObject()
  roundingConfig?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  effectiveFrom?: string;

  @IsOptional()
  @IsString()
  effectiveTo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceDocumentRef?: string;

  @IsOptional()
  @IsString()
  policyNotes?: string;
}

export class AddPolicyApplicabilityDto {
  @IsOptional()
  @IsString()
  collegeTypePublicId?: string;

  @IsOptional()
  @IsString()
  managementTypePublicId?: string;

  @IsOptional()
  @IsBoolean()
  minorityStatus?: boolean;

  @IsOptional()
  @IsString()
  minorityTypePublicId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  institutionCategory?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;

  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsString()
  offeringPublicId?: string;

  @IsOptional()
  @IsString()
  programmeStructurePublicId?: string;

  @IsOptional()
  @IsInt()
  priorityRank?: number;
}

export class CreatePolicyPoolDto {
  @IsString()
  @MaxLength(50)
  poolCode: string;

  @IsString()
  @MaxLength(150)
  poolName: string;

  @IsEnum(PoolType)
  poolType: PoolType;

  @IsOptional()
  @IsEnum(PoolSeatScope)
  seatScope?: PoolSeatScope;

  @IsOptional()
  @IsEnum(PoolCalculationBase)
  baseCalculationScope?: PoolCalculationBase;

  @IsOptional()
  @IsNumber()
  @Min(0)
  basePercentage?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  fixedSeatCount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  sequence?: number;

  @IsOptional()
  @IsBoolean()
  isAdditional?: boolean;
}

export class CreatePoolAllocationDto {
  @IsString()
  categoryPublicId: string;

  @IsOptional()
  @IsString()
  subcategoryPublicId?: string;

  @IsEnum(AllocationMethod)
  allocationMethod: AllocationMethod;

  @IsOptional()
  @IsNumber()
  @Min(0)
  allocationValue?: number;

  @IsOptional()
  @IsEnum(AllocationPercentageBase)
  percentageBase?: AllocationPercentageBase;

  @IsOptional()
  @IsInt()
  @Min(1)
  priorityOrder?: number;
}

export class CreateConversionRuleDto {
  @IsString()
  sourceCategoryPublicId: string;

  @IsString()
  targetCategoryPublicId: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  conversionSequence?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  conversionCondition?: string;

  @IsOptional()
  @IsBoolean()
  requiresSpecialAllotment?: boolean;

  @IsOptional()
  @IsBoolean()
  requiresPublicNotification?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  effectiveStage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceReference?: string;
}

export class CreateAdditionalSeatRuleDto {
  @IsString()
  @MaxLength(60)
  code: string;

  @IsString()
  @MaxLength(180)
  name: string;

  @IsString()
  categoryPublicId: string;

  @IsEnum(AdditionalSeatBasis)
  seatBasis: AdditionalSeatBasis;

  @IsNumber()
  @Min(0)
  seatValue: number;

  @IsOptional()
  @IsString()
  calculationBase?: string;

  @IsOptional()
  @IsEnum(AdditionalSeatUnitScope)
  unitScope?: AdditionalSeatUnitScope;

  @IsOptional()
  @IsBoolean()
  isReassignable?: boolean;

  @IsOptional()
  @IsBoolean()
  requiresUniversityApproval?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  priorityOrder?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceReference?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class SimulatePolicyVersionDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  sanctionedIntake: number;
}

export class GenerateSeatMatrixBatchDto {
  @IsOptional()
  @IsEnum(SeatMatrixGenerationMode)
  generationMode?: SeatMatrixGenerationMode;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  offeringPublicIds?: string[];
}

export class PolicyActionRemarksDto {
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class RequestSeatMatrixAdjustmentDto {
  @IsString()
  detailPublicId: string;

  @IsInt()
  @Min(0)
  @Type(() => Number)
  newCount: number;

  @IsString()
  adjustmentReason: string;

  @IsString()
  @MaxLength(200)
  supportingOrderReference: string;
}

export class DecideAdjustmentDto {
  @IsBoolean()
  approve: boolean;

  @IsOptional()
  @IsString()
  decisionRemarks?: string;
}

export class AcknowledgeSeatMatrixDto {
  @IsEnum(SeatMatrixAcknowledgementAction)
  actionType: SeatMatrixAcknowledgementAction;

  @IsOptional()
  @IsString()
  remarks?: string;
}

export class ManualSeatAllocationItemDto {
  @IsString()
  detailPublicId: string;

  @IsInt()
  @Min(0)
  @Type(() => Number)
  allocatedSeatCount: number;
}

export class ResolveManualSeatsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ManualSeatAllocationItemDto)
  allocations: ManualSeatAllocationItemDto[];

  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  orderReference?: string;
}

export class DirectSeatAllocationRowDto {
  @IsString()
  categoryCode: string;

  @IsString()
  poolCode: string;

  @IsString()
  poolName: string;

  @IsEnum(SeatType)
  seatType: SeatType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  percentageApplied?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  allocatedSeatCount: number;
}

export class SaveOfferingSeatMatrixDto {
  @IsString()
  offeringPublicId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  sanctionedIntake: number;

  @IsOptional()
  @IsString()
  patternCode?: string;

  @IsOptional()
  @IsBoolean()
  isSelfFinancing?: boolean;

  @IsOptional()
  @IsBoolean()
  approveAndPublish?: boolean;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DirectSeatAllocationRowDto)
  allocations: DirectSeatAllocationRowDto[];
}

export class AutoGenerateSeatMatrixDto {
  @IsOptional()
  @IsString()
  collegePublicId?: string;

  @IsOptional()
  @IsString()
  coursePublicId?: string;

  @IsOptional()
  @IsString()
  courseCode?: string;
}
