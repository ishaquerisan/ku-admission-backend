import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { College } from './models/college.model';
import { CollegeType } from './models/college-type.model';
import { ManagementType } from './models/management-type.model';
import { MinorityType } from './models/minority-type.model';
import { CollegeAdmissionRoute } from './models/college-admission-route.model';
import { UserCollegeAssignment } from './models/user-college-assignment.model';
import { User } from '../users/models/user.model';
import { Role } from '../roles/models/role.model';
import { UserRole } from '../users/models/user-role.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { CollegesService } from './colleges.service';
import { CollegesController } from './colleges.controller';
import { CollegeClassificationsController } from './college-classifications.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      College,
      CollegeType,
      ManagementType,
      MinorityType,
      CollegeAdmissionRoute,
      UserCollegeAssignment,
      User,
      Role,
      UserRole,
      CollegeCourse,
    ]),
  ],
  controllers: [CollegesController, CollegeClassificationsController],
  providers: [CollegesService],
  exports: [CollegesService],
})
export class CollegesModule {}
