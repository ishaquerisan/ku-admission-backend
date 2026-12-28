import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  BoardRecognitionStatus,
  BoardStatus,
  BoardType,
} from '../models/education-board.model';
import {
  ExaminationSchemeStatus,
  SchemeApprovalStatus,
} from '../models/examination-scheme.model';

export class CreateEducationBoardDto {
  @ApiProperty({ example: 'KERALA_DHSE' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  boardCode: string;

  @ApiProperty({ example: 'Kerala DHSE' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  boardName: string;

  @ApiPropertyOptional({ enum: BoardType, default: BoardType.STATE })
  @IsOptional()
  @IsEnum(BoardType)
  boardType?: BoardType;

  @ApiPropertyOptional({ default: 'India' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialWebsite?: string;

  @ApiPropertyOptional({ enum: BoardRecognitionStatus })
  @IsOptional()
  @IsEnum(BoardRecognitionStatus)
  recognitionStatus?: BoardRecognitionStatus;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isRecognisedForAdmission?: boolean;

  @ApiPropertyOptional({ enum: BoardStatus })
  @IsOptional()
  @IsEnum(BoardStatus)
  status?: BoardStatus;

  @ApiPropertyOptional({ example: 6, default: 6 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  maximumSubjectCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateEducationBoardDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  boardName?: string;

  @ApiPropertyOptional({ enum: BoardType })
  @IsOptional()
  @IsEnum(BoardType)
  boardType?: BoardType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ example: 6 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  maximumSubjectCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialWebsite?: string;

  @ApiPropertyOptional({ enum: BoardRecognitionStatus })
  @IsOptional()
  @IsEnum(BoardRecognitionStatus)
  recognitionStatus?: BoardRecognitionStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isRecognisedForAdmission?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateBoardStatusDto {
  @ApiProperty({ enum: BoardStatus })
  @IsEnum(BoardStatus)
  status: BoardStatus;
}

export class QueryEducationBoardsDto {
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
  search?: string;

  @IsOptional()
  @IsEnum(BoardStatus)
  status?: BoardStatus;

  @IsOptional()
  @IsEnum(BoardType)
  boardType?: BoardType;
}

export class CreateExaminationSchemeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  boardPublicId: string;

  @ApiProperty({ example: 'DHSE-HSE-2025' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  schemeCode: string;

  @ApiProperty({ example: 'Kerala Higher Secondary Examination (2025 Onwards)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  schemeName: string;

  @ApiProperty({ example: 'Higher Secondary' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  examinationType: string;

  @ApiProperty({ example: 2024 })
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  examYearFrom: number;

  @ApiPropertyOptional({ example: 2027 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  examYearTo?: number;

  @ApiProperty({ example: '2025-05-01' })
  @IsDateString()
  effectiveFrom: string;

  @ApiPropertyOptional({ example: '2028-05-31' })
  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateExaminationSchemeDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  schemeName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  examinationType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  examYearFrom?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  examYearTo?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class QueryExaminationSchemesDto {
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
  boardPublicId?: string;

  @IsOptional()
  @IsEnum(ExaminationSchemeStatus)
  status?: ExaminationSchemeStatus;

  @IsOptional()
  @IsEnum(SchemeApprovalStatus)
  approvalStatus?: SchemeApprovalStatus;
}
