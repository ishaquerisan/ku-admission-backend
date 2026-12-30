import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from '../users/models/user.model';
import { UserRole } from '../users/models/user-role.model';
import { StaffPermission } from '../users/models/staff-permission.model';
import { Role } from '../roles/models/role.model';
import { Permission } from '../permissions/models/permission.model';
import { RefreshSession } from './models/refresh-session.model';
import { PasswordResetToken } from './models/password-reset-token.model';
import { StudentContactVerification } from './models/student-contact-verification.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { StudentNotification } from '../applications/models/student-notification.model';
import { ApplicationWindowConfig } from '../applications/models/application-window-config.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { StudentRegistrationService } from './student-registration.service';
import { StudentRegistrationController } from './student-registration.controller';
import { DefaultOtpDeliveryProvider } from './otp-delivery.provider';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('auth.jwtAccessSecret', ''),
        signOptions: {
          expiresIn: configService.get<string>(
            'auth.jwtAccessExpiresIn',
            '15m',
          ) as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      }),
    }),
    SequelizeModule.forFeature([
      User,
      UserRole,
      StaffPermission,
      Role,
      Permission,
      RefreshSession,
      PasswordResetToken,
      StudentContactVerification,
      StudentProfile,
      StudentNotification,
      ApplicationWindowConfig,
      AcademicYear,
    ]),
  ],
  controllers: [AuthController, StudentRegistrationController],
  providers: [
    AuthService,
    StudentRegistrationService,
    DefaultOtpDeliveryProvider,
    JwtStrategy,
  ],
  exports: [AuthService],
})
export class AuthModule {}
