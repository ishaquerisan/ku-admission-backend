import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { EducationBoard } from './models/education-board.model';
import { ExaminationScheme } from './models/examination-scheme.model';
import { EducationBoardsService } from './education-boards.service';
import { EducationBoardsController } from './education-boards.controller';

@Module({
  imports: [SequelizeModule.forFeature([EducationBoard, ExaminationScheme])],
  controllers: [EducationBoardsController],
  providers: [EducationBoardsService],
  exports: [EducationBoardsService],
})
export class EducationBoardsModule {}
