import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAcademicStreamDto {
  @ApiProperty({ example: 'SCIENCE' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  streamCode: string;

  @ApiProperty({ example: 'Science' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  streamName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  broadGroup?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  displayOrder?: number;
}

export class UpdateAcademicStreamDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  streamName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  broadGroup?: string;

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

export class UpdateStreamStatusDto {
  @ApiProperty()
  @IsBoolean()
  isActive: boolean;
}
