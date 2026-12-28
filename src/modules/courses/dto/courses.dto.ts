import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CourseStatus, ProgrammeLevel } from '../models/course.model';
import { EligibilityProfileStatus } from '../models/course-eligibility-profile.model';

export class CreateProgrammeCategoryDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Z0-9_]{2,50}$/)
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

export class UpdateProgrammeCategoryDto {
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

export class CreateCourseDto {
  @ApiProperty({ example: 'FYUGP-BSC-CS' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  programmeCode: string;

  @ApiProperty({ example: 'B.Sc. Computer Science (Honours)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(220)
  programmeName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  shortName?: string;

  @ApiPropertyOptional({ enum: ProgrammeLevel, default: ProgrammeLevel.UG })
  @IsOptional()
  @IsEnum(ProgrammeLevel)
  programmeLevel?: ProgrammeLevel;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  programmeCategoryPublicId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  facultyGroup?: string;

  @ApiPropertyOptional({ default: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  durationYears?: number;

  @ApiPropertyOptional({ default: 8 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  durationSemesters?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  awardTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  defaultCapParticipation?: boolean;

  @ApiPropertyOptional({ default: 'CAP' })
  @IsOptional()
  @IsString()
  admissionRouteType?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  eligibilityProfileRequired?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  subjectSpecificIndexRequired?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isLanguageProgramme?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isProfessionalProgramme?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional({ enum: CourseStatus, default: CourseStatus.ACTIVE })
  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus;
}

export class UpdateCourseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  programmeName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shortName?: string;

  @ApiPropertyOptional({ enum: ProgrammeLevel })
  @IsOptional()
  @IsEnum(ProgrammeLevel)
  programmeLevel?: ProgrammeLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  programmeCategoryPublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  facultyGroup?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  durationYears?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  durationSemesters?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  awardTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  defaultCapParticipation?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  admissionRouteType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  eligibilityProfileRequired?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  subjectSpecificIndexRequired?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isLanguageProgramme?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isProfessionalProgramme?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;
}

export class UpdateCourseStatusDto {
  @ApiProperty({ enum: CourseStatus })
  @IsEnum(CourseStatus)
  status: CourseStatus;
}

export class UpsertEligibilityProfileDto {
  @ApiProperty({ example: 'Plus Two / Equivalent' })
  @IsString()
  @IsNotEmpty()
  qualifyingExamGroup: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  acceptedBoardGroup?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  acceptedStreamGroup?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  mandatorySubjectsEnabled?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  minimumAggregateEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  minimumAggregateValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  officialReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiPropertyOptional({ enum: EligibilityProfileStatus })
  @IsOptional()
  @IsEnum(EligibilityProfileStatus)
  status?: EligibilityProfileStatus;
}

export class QueryCoursesDto {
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
  @IsEnum(ProgrammeLevel)
  programmeLevel?: ProgrammeLevel;

  @IsOptional()
  @IsString()
  programmeCategoryPublicId?: string;

  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus;
}
