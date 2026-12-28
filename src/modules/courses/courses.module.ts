import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Course } from './models/course.model';
import { ProgrammeCategory } from './models/programme-category.model';
import { CourseEligibilityProfile } from './models/course-eligibility-profile.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { CoursesService } from './courses.service';
import { CoursesController } from './courses.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      Course,
      ProgrammeCategory,
      CourseEligibilityProfile,
      CollegeCourse,
    ]),
  ],
  controllers: [CoursesController],
  providers: [CoursesService],
  exports: [CoursesService],
})
export class CoursesModule {}
