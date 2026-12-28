import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AcademicStream } from './models/academic-stream.model';
import { AcademicStreamsService } from './academic-streams.service';
import { AcademicStreamsController } from './academic-streams.controller';

@Module({
  imports: [SequelizeModule.forFeature([AcademicStream])],
  controllers: [AcademicStreamsController],
  providers: [AcademicStreamsService],
  exports: [AcademicStreamsService],
})
export class AcademicStreamsModule {}
