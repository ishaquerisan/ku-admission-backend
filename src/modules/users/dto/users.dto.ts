import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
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
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UserStatus } from '../models/user.model';

export class CreateUserDto {
  @ApiProperty({ example: 'Dr. Priya Nair' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiPropertyOptional({ example: 'priya.nair@kannuruniversity.ac.in' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '9876543210' })
  @IsOptional()
  @Matches(/^[0-9+\-\s]{7,20}$/, {
    message: 'Mobile number must be a valid phone number.',
  })
  mobile?: string;

  @ApiProperty({ minLength: 10 })
  @IsString()
  @MinLength(10, { message: 'Password must be at least 10 characters long.' })
  password: string;

  @ApiPropertyOptional({ enum: UserStatus, default: UserStatus.ACTIVE })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiProperty({ type: [String], example: ['UNIVERSITY_ADMIN'] })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one role must be assigned.' })
  @IsString({ each: true })
  roleCodes: string[];

  @ApiPropertyOptional({
    type: [String],
    description: 'Optional per-user permission overrides (exact effective permission codes).',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissionCodes?: string[];
}

export class UpdateUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  fullName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^[0-9+\-\s]{7,20}$/, {
    message: 'Mobile number must be a valid phone number.',
  })
  mobile?: string;
}

export class UpdateUserStatusDto {
  @ApiProperty({ enum: UserStatus })
  @IsEnum(UserStatus)
  status: UserStatus;
}

export class AssignUserRolesDto {
  @ApiProperty({ type: [String], example: ['UNIVERSITY_ADMIN'] })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one role must be assigned.' })
  @IsString({ each: true })
  roleCodes: string[];
}

export class AssignUserPermissionsDto {
  @ApiPropertyOptional({
    type: [String],
    description: 'Exact list of permission codes this user should have.',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissionCodes?: string[];

  @ApiPropertyOptional({
    description: 'If true, removes all custom per-user overrides and reverts to role defaults.',
  })
  @IsOptional()
  @IsBoolean()
  resetToRoleDefaults?: boolean;
}

export class QueryUsersDto {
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
  @IsEnum(UserStatus)
  status?: UserStatus;

  @IsOptional()
  @IsString()
  role?: string;
}
