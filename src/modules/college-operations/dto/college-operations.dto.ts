import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  ConversationCategory,
  ConversationPriority,
  ConversationStatus,
  SpotSessionStatus,
  TransferType,
} from '../models/college-operations.enums';

export class CreateTransferDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  applicationPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  fromCollegePublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  toCollegePublicId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fromCourseOfferingPublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  toCourseOfferingPublicId?: string;

  @ApiPropertyOptional({ enum: TransferType, default: TransferType.INTER_COLLEGE })
  @IsOptional()
  @IsEnum(TransferType)
  transferType?: TransferType;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  approvalReference: string;

  @ApiProperty()
  @IsDateString()
  effectiveDate: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class AcknowledgeTransferDto {
  @ApiProperty({ enum: ['OUT', 'IN'] })
  @IsEnum(['OUT', 'IN'])
  direction: 'OUT' | 'IN';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class IssueTransferCertificateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  confirmationPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isReissue?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class CreateSpotSessionDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  collegePublicId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  courseOfferingPublicId?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(220)
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  approvalOrderReference: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedPoolCodes?: string[];

  @ApiProperty()
  @IsDateString()
  startsAt: string;

  @ApiProperty()
  @IsDateString()
  endsAt: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  allowOnlyPublishedRankCandidates?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateSpotSessionStatusDto {
  @ApiProperty({ enum: SpotSessionStatus })
  @IsEnum(SpotSessionStatus)
  status: SpotSessionStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class CreateSpotAllocationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  courseOfferingPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  applicationPublicId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  poolCode: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryCode?: string;

  @ApiPropertyOptional({ default: 'REGULAR' })
  @IsOptional()
  @IsString()
  seatType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class CreateConversationDto {
  @ApiPropertyOptional({ description: 'Required when university section initiates a conversation with a college.' })
  @IsOptional()
  @IsString()
  collegePublicId?: string;

  @ApiPropertyOptional({ description: 'Required when admin initiates a direct conversation with a Section Staff member.' })
  @IsOptional()
  @IsString()
  recipientUserPublicId?: string;

  @ApiProperty({ example: 'UG Admission Section' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  sectionName: string;

  @ApiProperty({ enum: ConversationCategory })
  @IsEnum(ConversationCategory)
  category: ConversationCategory;

  @ApiPropertyOptional({ enum: ConversationPriority, default: ConversationPriority.NORMAL })
  @IsOptional()
  @IsEnum(ConversationPriority)
  priority?: ConversationPriority;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  subject: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  linkedApplicationPublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  linkedDefectMemoPublicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  linkedSpotSessionPublicId?: string;
}

export class ReplyConversationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isInternalSectionNote?: boolean;

  @ApiPropertyOptional({ enum: ConversationStatus })
  @IsOptional()
  @IsEnum(ConversationStatus)
  status?: ConversationStatus;
}
