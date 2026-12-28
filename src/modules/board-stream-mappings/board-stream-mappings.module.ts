import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { BoardStream } from './models/board-stream.model';
import { BoardStreamSubject } from './models/board-stream-subject.model';
import { SubjectCombinationRule } from './models/subject-combination-rule.model';
import { SubjectCombinationRuleItem } from './models/subject-combination-rule-item.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import { ExaminationScheme } from '../education-boards/models/examination-scheme.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { AcademicSubject } from '../subjects/models/academic-subject.model';
import { BoardStreamMappingsService } from './board-stream-mappings.service';
import { BoardStreamMappingsController } from './board-stream-mappings.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      BoardStream,
      BoardStreamSubject,
      SubjectCombinationRule,
      SubjectCombinationRuleItem,
      EducationBoard,
      ExaminationScheme,
      AcademicStream,
      AcademicSubject,
    ]),
  ],
  controllers: [BoardStreamMappingsController],
  providers: [BoardStreamMappingsService],
  exports: [BoardStreamMappingsService],
})
export class BoardStreamMappingsModule {}
