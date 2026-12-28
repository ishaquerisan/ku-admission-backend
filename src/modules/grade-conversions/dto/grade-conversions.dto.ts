import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import {
  GradeConversionApprovalStatus,
  GradeConversionType,
  GradeRuleStatus,
} from '../models/grade-conversion-rule.model';

export class CreateGradeConversionRuleDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  schemePublicId: string;

  @ApiProperty({ example: 'A+' })
  @IsString()
  @IsNotEmpty()
  gradeCode: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minimumGradePoint?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maximumGradePoint?: number;

  @ApiProperty({ enum: GradeConversionType })
  @IsEnum(GradeConversionType)
  conversionType: GradeConversionType;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  convertedValue?: number;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;
}

export class UpdateGradeConversionRuleDto {
  @ApiPropertyOptional({ enum: GradeConversionType })
  @IsOptional()
  @IsEnum(GradeConversionType)
  conversionType?: GradeConversionType;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  convertedValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional({ enum: GradeConversionApprovalStatus })
  @IsOptional()
  @IsEnum(GradeConversionApprovalStatus)
  approvalStatus?: GradeConversionApprovalStatus;

  @ApiPropertyOptional({ enum: GradeRuleStatus })
  @IsOptional()
  @IsEnum(GradeRuleStatus)
  status?: GradeRuleStatus;
}
