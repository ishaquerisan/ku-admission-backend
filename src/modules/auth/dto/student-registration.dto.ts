import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MinLength,
} from 'class-validator';
import { VerificationChannel } from '../models/student-contact-verification.model';

export class StudentRegisterDto {
  @ApiProperty({ example: 'Ananya Krishnan' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: 'ananya.k@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '9876543210' })
  @Matches(/^[0-9+\-\s]{10,15}$/, {
    message: 'Enter a valid mobile number (10–15 digits).',
  })
  mobile: string;

  @ApiProperty({ minLength: 10 })
  @IsString()
  @MinLength(10, { message: 'Password must be at least 10 characters long.' })
  password: string;

  @ApiProperty({ default: true })
  @IsBoolean()
  consentAccepted: boolean;

  @ApiPropertyOptional({ enum: VerificationChannel, default: VerificationChannel.EMAIL })
  @IsOptional()
  @IsEnum(VerificationChannel)
  preferredChannel?: VerificationChannel;

  @ApiPropertyOptional({
    description: 'Public ID of the Admission Application Window registration link',
  })
  @IsOptional()
  @IsString()
  windowPublicId?: string;
}

export class VerifyContactDto {
  @ApiProperty({ example: 'ananya.k@example.com' })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6, { message: 'Verification code must be 6 digits.' })
  otp: string;
}

export class ResendVerificationDto {
  @ApiProperty({ example: 'ananya.k@example.com' })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiPropertyOptional({ enum: VerificationChannel })
  @IsOptional()
  @IsEnum(VerificationChannel)
  channel?: VerificationChannel;
}
