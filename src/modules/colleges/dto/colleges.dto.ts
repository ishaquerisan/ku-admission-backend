import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CollegeStatus } from '../models/college.model';

export class CreateLookupItemDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Z0-9_]{2,50}$/, {
    message: 'Code must be uppercase letters, numbers, or underscores.',
  })
  code: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateLookupItemDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateCollegeDto {
  @ApiProperty({ example: 'KU-COL-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  collegeCode: string;

  @ApiProperty({ example: 'Government Brennen College, Thalassery' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(220)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  shortName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1800)
  @Max(2100)
  establishmentYear?: number;

  @ApiProperty({ description: 'Public ID of CollegeType' })
  @IsString()
  @IsNotEmpty()
  collegeTypePublicId: string;

  @ApiPropertyOptional({ description: 'Public ID of ManagementType' })
  @IsOptional()
  @IsString()
  managementTypePublicId?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  minorityStatus?: boolean;

  @ApiPropertyOptional({ description: 'Public ID of MinorityType' })
  @IsOptional()
  @IsString()
  minorityTypePublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  managingCommunity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  institutionCategory?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  addressLine1: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine2?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  locality?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  postOffice?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(16)
  pinCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  district: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  taluk?: string;

  @ApiPropertyOptional({ default: 'Kerala' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiPropertyOptional({ default: 'India' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiProperty()
  @IsEmail()
  officialEmail: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  officialPhone: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  website?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  principalName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  principalContact?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  participatesInCap?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  hasManagementRoute?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  hasCommunityRoute?: boolean;

  @ApiPropertyOptional({ enum: CollegeStatus, default: CollegeStatus.ACTIVE })
  @IsOptional()
  @IsEnum(CollegeStatus)
  status?: CollegeStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  internalRemarks?: string;
}

export class UpdateCollegeDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(220)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  shortName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1800)
  @Max(2100)
  establishmentYear?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  collegeTypePublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  managementTypePublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  minorityStatus?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  minorityTypePublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  managingCommunity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  institutionCategory?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  addressLine1?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  addressLine2?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locality?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  postOffice?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pinCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  district?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taluk?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  officialEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  principalName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  principalContact?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  participatesInCap?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasManagementRoute?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasCommunityRoute?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  internalRemarks?: string;
}

export class UpdateCollegeStatusDto {
  @ApiProperty({ enum: CollegeStatus })
  @IsEnum(CollegeStatus)
  status: CollegeStatus;
}

export class CollegeStaffItemDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  userPublicId: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class AssignCollegeStaffDto {
  @ApiProperty({ type: [CollegeStaffItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CollegeStaffItemDto)
  staff: CollegeStaffItemDto[];
}

export class QueryCollegesDto {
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
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  taluk?: string;

  @IsOptional()
  @IsString()
  collegeTypePublicId?: string;

  @IsOptional()
  @IsString()
  managementTypePublicId?: string;

  @IsOptional()
  @IsString()
  minorityStatus?: string;

  @IsOptional()
  @IsString()
  participatesInCap?: string;

  @IsOptional()
  @IsEnum(CollegeStatus)
  status?: CollegeStatus;
}
