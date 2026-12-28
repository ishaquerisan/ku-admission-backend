import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { LanguageType, SubjectCategory } from '../models/academic-subject.model';

export class CreateAcademicSubjectDto {
  @ApiProperty({ example: 'ENG' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  subjectCode: string;

  @ApiProperty({ example: 'English' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  subjectName: string;

  @ApiProperty({ enum: SubjectCategory })
  @IsEnum(SubjectCategory)
  subjectCategory: SubjectCategory;

  @ApiProperty({ default: false })
  @IsBoolean()
  isLanguage: boolean;

  @ApiPropertyOptional({ enum: LanguageType, nullable: true })
  @IsOptional()
  @IsEnum(LanguageType)
  languageType?: LanguageType | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  displayOrder?: number;
}

export class UpdateAcademicSubjectDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  subjectName?: string;

  @ApiPropertyOptional({ enum: SubjectCategory })
  @IsOptional()
  @IsEnum(SubjectCategory)
  subjectCategory?: SubjectCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isLanguage?: boolean;

  @ApiPropertyOptional({ enum: LanguageType, nullable: true })
  @IsOptional()
  @IsEnum(LanguageType)
  languageType?: LanguageType | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  displayOrder?: number;
}

export class UpdateSubjectStatusDto {
  @ApiProperty()
  @IsBoolean()
  isActive: boolean;
}

export class QueryAcademicSubjectsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit = 50;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(SubjectCategory)
  subjectCategory?: SubjectCategory;

  @IsOptional()
  @IsString()
  isLanguage?: string;
}
