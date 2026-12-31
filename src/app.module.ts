import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import configuration from './config/configuration';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { AcademicYearsModule } from './modules/academic-years/academic-years.module';
import { SystemSettingsModule } from './modules/system-settings/system-settings.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { UniversitiesModule } from './modules/universities/universities.module';
import { CollegesModule } from './modules/colleges/colleges.module';
import { CoursesModule } from './modules/courses/courses.module';
import { AffiliationsModule } from './modules/affiliations/affiliations.module';
import { CollegeCoursesModule } from './modules/college-courses/college-courses.module';
import { CourseIntakesModule } from './modules/course-intakes/course-intakes.module';
import { EducationBoardsModule } from './modules/education-boards/education-boards.module';
import { AcademicStreamsModule } from './modules/academic-streams/academic-streams.module';
import { SubjectsModule } from './modules/subjects/subjects.module';
import { BoardStreamMappingsModule } from './modules/board-stream-mappings/board-stream-mappings.module';
import { GradeConversionsModule } from './modules/grade-conversions/grade-conversions.module';
import { StudentProfilesModule } from './modules/student-profiles/student-profiles.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { ApplicationsModule } from './modules/applications/applications.module';
import { EligibilityIndexModule } from './modules/eligibility-index/eligibility-index.module';
import { AdmissionsPlatformModule } from './modules/admissions-platform/admissions-platform.module';
import { ReservationSeatMatrixModule } from './modules/reservation-seat-matrix/reservation-seat-matrix.module';
import { RankListsModule } from './modules/rank-lists/rank-lists.module';
import { AllotmentModule } from './modules/allotment/allotment.module';
import { AdmissionConfirmationModule } from './modules/admission-confirmation/admission-confirmation.module';
import { CollegeOperationsModule } from './modules/college-operations/college-operations.module';
import { SectionAdminModule } from './modules/section-admin/section-admin.module';
import { PostAllotmentModule } from './modules/post-allotment/post-allotment.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          ttl: configService.get<number>('throttle.ttlMs', 60000),
          limit: configService.get<number>('throttle.limit', 100),
        },
      ],
    }),
    DatabaseModule,
    HealthModule,
    // Level 1
    AuditLogsModule,
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    AcademicYearsModule,
    SystemSettingsModule,
    DashboardModule,
    // Level 2
    UniversitiesModule,
    CollegesModule,
    CoursesModule,
    AffiliationsModule,
    CollegeCoursesModule,
    CourseIntakesModule,
    // Level 3
    EducationBoardsModule,
    AcademicStreamsModule,
    SubjectsModule,
    BoardStreamMappingsModule,
    GradeConversionsModule,
    // Level 4
    StudentProfilesModule,
    UploadsModule,
    ApplicationsModule,
    // Level 5
    EligibilityIndexModule,
    // Level 5.5
    AdmissionsPlatformModule,
    // Level 6
    ReservationSeatMatrixModule,
    // Level 7
    RankListsModule,
    // Level 8
    AllotmentModule,
    // Level 9
    AdmissionConfirmationModule,
    // Level 10
    CollegeOperationsModule,
    // Level 11
    SectionAdminModule,
    // Level 12
    PostAllotmentModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: TransformResponseInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
