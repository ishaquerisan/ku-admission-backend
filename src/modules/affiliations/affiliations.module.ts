import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Affiliation } from './models/affiliation.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CollegesModule } from '../colleges/colleges.module';
import { AffiliationsService } from './affiliations.service';
import { AffiliationsController } from './affiliations.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([Affiliation, College, Course, CollegeCourseOffering]),
    CollegesModule,
  ],
  controllers: [AffiliationsController],
  providers: [AffiliationsService],
  exports: [AffiliationsService],
})
export class AffiliationsModule {}
