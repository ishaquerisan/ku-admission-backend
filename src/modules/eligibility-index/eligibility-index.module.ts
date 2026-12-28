import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { Course } from '../courses/models/course.model';
import { College } from '../colleges/models/college.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { AcademicSubject } from '../subjects/models/academic-subject.model';
import { BoardStream } from '../board-stream-mappings/models/board-stream.model';
import { BoardStreamSubject } from '../board-stream-mappings/models/board-stream-subject.model';
import { Application } from '../applications/models/application.model';
import { CalculationRuleSet } from './models/calculation-rule-set.model';
import { ProgrammeEligibilityRule } from './models/programme-eligibility-rule.model';
import { BoardCalculationRule } from './models/board-calculation-rule.model';
import { ProgrammeIndexRule } from './models/programme-index-rule.model';
import { WeightageRule } from './models/weightage-rule.model';
import { AttemptDeductionRule } from './models/attempt-deduction-rule.model';
import { CalculationRuleApproval } from './models/calculation-rule-approval.model';
import { ApplicationCourseEvaluation } from './models/application-course-evaluation.model';
import { CalculationBatch } from './models/calculation-batch.model';
import { CourseEligibilityRule } from './models/course-eligibility-rule.model';
import { CourseEligibilityCondition } from './models/course-eligibility-condition.model';
import { CourseIndexRule } from './models/course-index-rule.model';
import { CourseIndexComponent } from './models/course-index-component.model';
import { CalculationEngineService } from './calculation-engine.service';
import { EligibilityIndexService } from './eligibility-index.service';
import { EligibilityIndexController } from './eligibility-index.controller';
import { EligibilityConditionEvaluatorService } from './eligibility-condition-evaluator.service';
import { CourseEligibilityRulesService } from './course-eligibility-rules.service';
import { CourseEligibilityRulesController } from './course-eligibility-rules.controller';
import { IndexComponentEvaluatorService } from './index-component-evaluator.service';
import { CourseIndexRulesService } from './course-index-rules.service';
import { CourseIndexRulesController } from './course-index-rules.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      CalculationRuleSet,
      ProgrammeEligibilityRule,
      BoardCalculationRule,
      ProgrammeIndexRule,
      WeightageRule,
      AttemptDeductionRule,
      CalculationRuleApproval,
      ApplicationCourseEvaluation,
      CalculationBatch,
      CourseEligibilityRule,
      CourseEligibilityCondition,
      CourseIndexRule,
      CourseIndexComponent,
      Application,
      Course,
      College,
      CollegeCourse,
      AcademicYear,
      EducationBoard,
      AcademicStream,
      AcademicSubject,
      BoardStream,
      BoardStreamSubject,
    ]),
    AuditLogsModule,
  ],
  controllers: [
    EligibilityIndexController,
    CourseEligibilityRulesController,
    CourseIndexRulesController,
  ],
  providers: [
    CalculationEngineService,
    EligibilityIndexService,
    EligibilityConditionEvaluatorService,
    CourseEligibilityRulesService,
    IndexComponentEvaluatorService,
    CourseIndexRulesService,
  ],
  exports: [
    CalculationEngineService,
    EligibilityIndexService,
    EligibilityConditionEvaluatorService,
    CourseEligibilityRulesService,
    IndexComponentEvaluatorService,
    CourseIndexRulesService,
  ],
})
export class EligibilityIndexModule {}
