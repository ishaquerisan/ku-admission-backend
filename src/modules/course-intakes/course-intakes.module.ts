import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CourseIntake } from './models/course-intake.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { CollegesModule } from '../colleges/colleges.module';
import { CourseIntakesService } from './course-intakes.service';
import { CourseIntakesController } from './course-intakes.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      CourseIntake,
      CollegeCourseOffering,
      College,
      Course,
      AcademicYear,
    ]),
    CollegesModule,
  ],
  controllers: [CourseIntakesController],
  providers: [CourseIntakesService],
  exports: [CourseIntakesService],
})
export class CourseIntakesModule {}
