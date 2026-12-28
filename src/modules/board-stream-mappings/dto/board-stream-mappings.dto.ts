import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { MappingStatus } from '../models/board-stream.model';
import {
  MappedSubjectType,
  MarksStructureType,
} from '../models/board-stream-subject.model';
import { LanguageType } from '../../subjects/models/academic-subject.model';
import { CombinationRuleStatus } from '../models/subject-combination-rule.model';
import { CombinationRequirementType } from '../models/subject-combination-rule-item.model';

export class CreateBoardStreamDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  schemePublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  boardPublicId?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  streamPublicId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  boardStreamCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  boardStreamName?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  displayOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateBoardStreamDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  boardStreamCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  boardStreamName?: string;

  @ApiPropertyOptional({ enum: MappingStatus })
  @IsOptional()
  @IsEnum(MappingStatus)
  status?: MappingStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  displayOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class CreateBoardStreamSubjectDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  boardStreamPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  subjectPublicId: string;

  @ApiProperty({ example: '01' })
  @IsString()
  @IsNotEmpty()
  boardSubjectCode: string;

  @ApiProperty({ example: 'Part I English' })
  @IsString()
  @IsNotEmpty()
  boardSubjectName: string;

  @ApiPropertyOptional({ enum: MappedSubjectType, default: MappedSubjectType.ELECTIVE })
  @IsOptional()
  @IsEnum(MappedSubjectType)
  subjectType?: MappedSubjectType;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  isLanguageOverride?: boolean | null;

  @ApiPropertyOptional({ enum: LanguageType, nullable: true })
  @IsOptional()
  @IsEnum(LanguageType)
  languageTypeOverride?: LanguageType | null;

  @ApiPropertyOptional({ enum: MarksStructureType, default: MarksStructureType.TOTAL_ONLY })
  @IsOptional()
  @IsEnum(MarksStructureType)
  marksStructureType?: MarksStructureType;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  theoryMaxMarks?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  practicalMaxMarks?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  internalMaxMarks?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  otherComponentMaxMarks?: number | null;

  @ApiProperty({ example: 200 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalMaxMarks: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isCompulsory?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isOptional?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isVocational?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  displayOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateBoardStreamSubjectDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  boardSubjectCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  boardSubjectName?: string;

  @ApiPropertyOptional({ enum: MappedSubjectType })
  @IsOptional()
  @IsEnum(MappedSubjectType)
  subjectType?: MappedSubjectType;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  isLanguageOverride?: boolean | null;

  @ApiPropertyOptional({ enum: LanguageType, nullable: true })
  @IsOptional()
  @IsEnum(LanguageType)
  languageTypeOverride?: LanguageType | null;

  @ApiPropertyOptional({ enum: MarksStructureType })
  @IsOptional()
  @IsEnum(MarksStructureType)
  marksStructureType?: MarksStructureType;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  theoryMaxMarks?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  practicalMaxMarks?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  internalMaxMarks?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  otherComponentMaxMarks?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalMaxMarks?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isCompulsory?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isOptional?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isVocational?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  displayOrder?: number;

  @ApiPropertyOptional({ enum: MappingStatus })
  @IsOptional()
  @IsEnum(MappingStatus)
  status?: MappingStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class CombinationRuleItemInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subjectPublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subjectGroupCode?: string;

  @ApiProperty({ enum: CombinationRequirementType })
  @IsEnum(CombinationRequirementType)
  requirementType: CombinationRequirementType;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minCount?: number;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxCount?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  displayOrder?: number;
}

export class CreateSubjectCombinationRuleDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  boardStreamPublicId: string;

  @ApiProperty({ example: 'DHSE-SCI-STD' })
  @IsString()
  @IsNotEmpty()
  ruleCode: string;

  @ApiProperty({ example: 'DHSE Science Standard 6-Subject Combination' })
  @IsString()
  @IsNotEmpty()
  ruleName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ default: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  minSubjectCount: number;

  @ApiProperty({ default: 6 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  maxSubjectCount: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  requiresSeparateApplication?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  effectiveExamYearFrom?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  effectiveExamYearTo?: number;

  @ApiPropertyOptional({ enum: CombinationRuleStatus, default: CombinationRuleStatus.ACTIVE })
  @IsOptional()
  @IsEnum(CombinationRuleStatus)
  status?: CombinationRuleStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional({ type: [CombinationRuleItemInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CombinationRuleItemInputDto)
  items?: CombinationRuleItemInputDto[];
}

export class ValidateSubjectCombinationDto {
  @ApiProperty({ type: [String], description: 'Selected subject publicIds' })
  @IsArray()
  @IsString({ each: true })
  subjectPublicIds: string[];
}
