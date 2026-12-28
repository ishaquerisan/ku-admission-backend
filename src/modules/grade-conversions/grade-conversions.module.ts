import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { GradeConversionRule } from './models/grade-conversion-rule.model';
import { ExaminationScheme } from '../education-boards/models/examination-scheme.model';
import { GradeConversionsService } from './grade-conversions.service';
import { GradeConversionsController } from './grade-conversions.controller';

@Module({
  imports: [SequelizeModule.forFeature([GradeConversionRule, ExaminationScheme])],
  controllers: [GradeConversionsController],
  providers: [GradeConversionsService],
  exports: [GradeConversionsService],
})
export class GradeConversionsModule {}
