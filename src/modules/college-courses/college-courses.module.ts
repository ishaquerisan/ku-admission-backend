import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CollegeCourse } from './models/college-course.model';
import { CollegeCourseOffering } from './models/college-course-offering.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { Affiliation } from '../affiliations/models/affiliation.model';
import { CollegesModule } from '../colleges/colleges.module';
import { CollegeCoursesService } from './college-courses.service';
import { CollegeCoursesController } from './college-courses.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      CollegeCourse,
      CollegeCourseOffering,
      College,
      Course,
      AcademicYear,
      Affiliation,
    ]),
    CollegesModule,
  ],
  controllers: [CollegeCoursesController],
  providers: [CollegeCoursesService],
  exports: [CollegeCoursesService],
})
export class CollegeCoursesModule {}
