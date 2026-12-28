import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';

export class UpdateSettingItemDto {
  @ApiProperty({ example: 'portal_title' })
  @IsString()
  @IsNotEmpty()
  key: string;

  @ApiProperty({ example: 'FYUGP Admission Management Portal' })
  @IsString()
  value: string;
}

export class UpdateSystemSettingsDto {
  @ApiProperty({ type: [UpdateSettingItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UpdateSettingItemDto)
  settings: UpdateSettingItemDto[];
}
