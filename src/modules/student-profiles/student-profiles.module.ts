import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { StudentProfile } from './models/student-profile.model';
import { StudentAddress } from './models/student-address.model';
import { User } from '../users/models/user.model';
import { StudentProfilesService } from './student-profiles.service';
import { StudentProfilesController } from './student-profiles.controller';

@Module({
  imports: [SequelizeModule.forFeature([StudentProfile, StudentAddress, User])],
  controllers: [StudentProfilesController],
  providers: [StudentProfilesService],
  exports: [StudentProfilesService],
})
export class StudentProfilesModule {}
