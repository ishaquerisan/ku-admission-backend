import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AdmissionCycleStatus } from '../admissions-platform/models/admissions-platform.enums';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { CollegeCourseOffering, OfferingStatus } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { College } from '../colleges/models/college.model';
import { CollegeType } from '../colleges/models/college-type.model';
import { ManagementType } from '../colleges/models/management-type.model';
import { Course } from '../courses/models/course.model';
import { CourseIntake, CourseIntakeStatus } from '../course-intakes/models/course-intake.model';
import { ReservationCategory } from '../applications/models/reservation-category.model';
import { CollegesService } from '../colleges/colleges.service';
import { SeatMatrixBatch } from './models/seat-matrix-batch.model';
import { SeatMatrix } from './models/seat-matrix.model';
import { SeatMatrixDetail } from './models/seat-matrix-detail.model';
import { SeatMatrixAdjustment } from './models/seat-matrix-adjustment.model';
import { SeatMatrixStatusHistory } from './models/seat-matrix-status-history.model';
import { SeatMatrixAcknowledgement } from './models/seat-matrix-acknowledgement.model';
import { ReservationPolicyVersion } from './models/reservation-policy-version.model';
import { ReservationPolicySet } from './models/reservation-policy-set.model';
import { ReservationConversionRule } from './models/reservation-conversion-rule.model';
import {
  SeatMatrixAdjustmentStatus,
  SeatMatrixBatchStatus,
  SeatMatrixGenerationMode,
  SeatMatrixStatus,
  SeatType,
} from './models/reservation-seat-matrix.enums';
import {
  AcknowledgeSeatMatrixDto,
  AutoGenerateSeatMatrixDto,
  DecideAdjustmentDto,
  GenerateSeatMatrixBatchDto,
  PolicyActionRemarksDto,
  RequestSeatMatrixAdjustmentDto,
  ResolveManualSeatsDto,
  SaveOfferingSeatMatrixDto,
} from './dto/reservation-seat-matrix.dto';
import { ReservationPolicyService } from './reservation-policy.service';
import { SeatMatrixCalculationService } from './seat-matrix-calculation.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class SeatMatrixService {
  constructor(
    @InjectModel(AdmissionCycle)
    private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(AdmissionType)
    private readonly admissionTypeModel: typeof AdmissionType,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(CourseIntake)
    private readonly intakeModel: typeof CourseIntake,
    @InjectModel(SeatMatrixBatch)
    private readonly batchModel: typeof SeatMatrixBatch,
    @InjectModel(SeatMatrix)
    private readonly matrixModel: typeof SeatMatrix,
    @InjectModel(SeatMatrixDetail)
    private readonly detailModel: typeof SeatMatrixDetail,
    @InjectModel(SeatMatrixAdjustment)
    private readonly adjustmentModel: typeof SeatMatrixAdjustment,
    @InjectModel(SeatMatrixStatusHistory)
    private readonly historyModel: typeof SeatMatrixStatusHistory,
    @InjectModel(SeatMatrixAcknowledgement)
    private readonly ackModel: typeof SeatMatrixAcknowledgement,
    @InjectModel(ReservationConversionRule)
    private readonly conversionModel: typeof ReservationConversionRule,
    @InjectModel(CollegeType)
    private readonly collegeTypeModel: typeof CollegeType,
    @InjectModel(ReservationCategory)
    private readonly categoryModel: typeof ReservationCategory,
    private readonly policyService: ReservationPolicyService,
    private readonly calcService: SeatMatrixCalculationService,
    private readonly collegesService: CollegesService,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private async resolveCycle(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    if (cyclePublicId === 'default' || cyclePublicId === 'ug-default') {
      let admissionType: AdmissionType | null = null;
      if (expectedAdmissionTypeId) {
        admissionType = await this.admissionTypeModel.findByPk(expectedAdmissionTypeId);
      }
      if (!admissionType) {
        admissionType =
          (await this.admissionTypeModel.findOne({ where: { code: 'UG' } })) ||
          (await this.admissionTypeModel.findOne({ order: [['id', 'ASC']] }));
      }
      if (!admissionType) {
        throw new NotFoundException('UG admission type is not configured.');
      }

      const activeYear =
        (await this.academicYearModel.findOne({ where: { status: 'ACTIVE' } })) ||
        (await this.academicYearModel.findOne({ order: [['id', 'DESC']] }));
      if (!activeYear) {
        throw new NotFoundException('No academic year configured.');
      }

      let cycle = await this.cycleModel.findOne({
        where: {
          admissionTypeId: admissionType.id,
          academicYearId: activeYear.id,
        },
        include: [AdmissionType, AcademicYear],
      });

      if (!cycle) {
        const created = await this.cycleModel.create({
          admissionTypeId: admissionType.id,
          academicYearId: activeYear.id,
          code: `${admissionType.code}-${activeYear.code}`,
          name: `${admissionType.name} (${activeYear.name})`,
          status: AdmissionCycleStatus.OPEN,
        } as unknown as AdmissionCycle);
        cycle = await this.cycleModel.findByPk(created.id, {
          include: [AdmissionType, AcademicYear],
        });
      }
      return cycle!;
    }

    const cycle = await this.cycleModel.findOne({
      where: { publicId: cyclePublicId },
      include: [AdmissionType, AcademicYear],
    });
    if (!cycle) throw new NotFoundException('Admission cycle not found.');
    if (expectedAdmissionTypeId && cycle.admissionTypeId !== expectedAdmissionTypeId) {
      throw new ForbiddenException(
        'Admission cycle does not belong to your active admission stream.',
      );
    }
    return cycle;
  }

  // =========================================================================
  // GROUPED SEAT MATRIX OVERVIEW (COLLEGE TYPE / MANAGEMENT / SELF-FINANCING)
  // =========================================================================

  async getGroupedOfferingsForCycle(
    cyclePublicId: string,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);

    const [offerings, currentMatrices, unaidedCollegeType] = await Promise.all([
      this.offeringModel.findAll({
        where: {
          academicYearId: cycle.academicYearId,
          offeringStatus: OfferingStatus.ACTIVE,
          [Op.or]: [
            { admissionTypeId: cycle.admissionTypeId },
            { admissionTypeId: null },
          ],
        },
        include: [
          {
            model: CollegeCourse,
            required: true,
            include: [
              { model: College, include: [CollegeType, ManagementType] },
              { model: Course },
            ],
          },
        ],
      }),
      this.matrixModel.findAll({
        where: { admissionCycleId: cycle.id, isCurrent: true },
        include: [
          {
            model: ReservationPolicyVersion,
            include: [ReservationPolicySet],
          },
          {
            model: SeatMatrixDetail,
            include: [
              { model: ReservationCategory, as: 'category' },
              { model: ReservationCategory, as: 'subcategory' },
            ],
          },
        ],
      }),
      this.collegeTypeModel.findOne({ where: { code: 'UNAIDED' } }),
    ]);

    const offeringIds = offerings.map((o) => o.id);
    const intakes =
      offeringIds.length > 0
        ? await this.intakeModel.findAll({
            where: {
              collegeCourseOfferingId: { [Op.in]: offeringIds },
              status: {
                [Op.in]: [CourseIntakeStatus.APPROVED, CourseIntakeStatus.PUBLISHED],
              },
            },
            order: [['versionNumber', 'DESC']],
          })
        : [];

    const intakeByOfferingId = new Map<number, CourseIntake>();
    for (const i of intakes) {
      if (!intakeByOfferingId.has(i.collegeCourseOfferingId)) {
        intakeByOfferingId.set(i.collegeCourseOfferingId, i);
      }
    }

    const matrixByOfferingId = new Map<number, SeatMatrix>();
    for (const m of currentMatrices) {
      matrixByOfferingId.set(m.courseOfferingId, m);
    }

    type GroupKey =
      | 'GOVT'
      | 'AIDED_NON_MINORITY'
      | 'AIDED_MINORITY'
      | 'AIDED_SELF_FINANCING'
      | 'UNAIDED_SELF_FINANCING';

    const GROUP_META: Record<
      GroupKey,
      { title: string; subtitle: string; badge: string; order: number }
    > = {
      GOVT: {
        title: 'Government Colleges Group',
        subtitle:
          'All Government & Govt. Educational Institutions sharing the standard Government Mandatory Reservation pattern.',
        badge: 'Government',
        order: 1,
      },
      AIDED_NON_MINORITY: {
        title: 'Aided Colleges — Regular Courses (Non-Minority)',
        subtitle:
          'Aided non-minority colleges grouped by management type (Merit / SC-ST / Community / Management quota).',
        badge: 'Aided · Non-Minority',
        order: 2,
      },
      AIDED_MINORITY: {
        title: 'Aided Colleges — Regular Courses (Minority)',
        subtitle:
          'Aided minority colleges grouped by management type (Merit / SC-ST / Minority Community / Management quota).',
        badge: 'Aided · Minority',
        order: 3,
      },
      AIDED_SELF_FINANCING: {
        title: 'Aided Colleges — Self-Financing Courses',
        subtitle:
          'Self-financing courses offered inside Aided colleges — separated automatically to apply the 50% Merit / 50% Management pattern.',
        badge: 'Aided · Self-Financing',
        order: 4,
      },
      UNAIDED_SELF_FINANCING: {
        title: 'Self-Financing / Private (Unaided) Colleges Group',
        subtitle:
          'Unaided private colleges sharing the 50% Merit (with mandatory reservation) / 50% Management seat matrix model.',
        badge: 'Self-Financing / Private',
        order: 5,
      },
    };

    const grouped = new Map<
      GroupKey,
      {
        groupKey: GroupKey;
        title: string;
        subtitle: string;
        badge: string;
        order: number;
        collegeIds: Set<string>;
        managementTypes: Set<string>;
        offeringPublicIds: string[];
        generatedCount: number;
        needsReviewCount: number;
        publishedCount: number;
        missingIntakeCount: number;
        samplePolicy: {
          policySetName: string;
          policySetCode: string;
          versionNumber: number;
          status: string;
          roundingMethod: string;
        } | null;
        offerings: Array<{
          offeringPublicId: string;
          collegePublicId: string;
          collegeCode: string;
          collegeName: string;
          collegeTypeCode: string;
          managementTypeName: string;
          minorityStatus: boolean;
          district: string;
          courseCode: string;
          courseName: string;
          isSelfFinancing: boolean;
          canToggleSelfFinancing: boolean;
          sanctionedIntake: number | null;
          matrixStatus: string | null;
          matrixPublicId: string | null;
          totalAllocatedSeats: number | null;
          patternCode: string | null;
          savedAllocations: Array<{
            categoryCode: string;
            poolCode: string;
            poolName: string;
            seatType: string;
            percentageApplied: number | null;
            allocatedSeatCount: number;
          }>;
        }>;
      }
    >();

    for (const [k, meta] of Object.entries(GROUP_META) as Array<
      [GroupKey, (typeof GROUP_META)[GroupKey]]
    >) {
      grouped.set(k, {
        groupKey: k,
        ...meta,
        collegeIds: new Set(),
        managementTypes: new Set(),
        offeringPublicIds: [],
        generatedCount: 0,
        needsReviewCount: 0,
        publishedCount: 0,
        missingIntakeCount: 0,
        samplePolicy: null,
        offerings: [],
      });
    }

    for (const offering of offerings) {
      const college = offering.collegeCourse?.college;
      const course = offering.collegeCourse?.course;
      if (!college || !course) continue;

      const ctCode = (college.collegeType?.code || '').toUpperCase();
      const mtName = college.managementType?.name || 'General Management';
      const isAided = ctCode === 'AIDED';
      const isUnaided = ctCode === 'UNAIDED';

      let key: GroupKey = 'GOVT';
      if (isUnaided) {
        key = 'UNAIDED_SELF_FINANCING';
      } else if (isAided && offering.isSelfFinancing) {
        key = 'AIDED_SELF_FINANCING';
      } else if (isAided && college.minorityStatus) {
        key = 'AIDED_MINORITY';
      } else if (isAided) {
        key = 'AIDED_NON_MINORITY';
      } else {
        key = 'GOVT';
      }

      const bucket = grouped.get(key)!;
      bucket.collegeIds.add(college.publicId);
      bucket.managementTypes.add(mtName);
      bucket.offeringPublicIds.push(offering.publicId);

      const intake = intakeByOfferingId.get(offering.id);
      if (!intake) bucket.missingIntakeCount += 1;

      const matrix = matrixByOfferingId.get(offering.id);
      if (matrix) {
        bucket.generatedCount += 1;
        if (
          matrix.status === SeatMatrixStatus.NEEDS_REVIEW ||
          matrix.status === SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION
        ) {
          bucket.needsReviewCount += 1;
        }
        if (matrix.status === SeatMatrixStatus.PUBLISHED) {
          bucket.publishedCount += 1;
        }
      }

      if (!bucket.samplePolicy) {
        const effectiveCollegeTypeId =
          offering.isSelfFinancing && unaidedCollegeType
            ? unaidedCollegeType.id
            : college.collegeTypeId;

        const res = await this.policyService.resolvePolicyForOffering({
          admissionTypeId: cycle.admissionTypeId,
          admissionCycleId: cycle.id,
          academicYearId: cycle.academicYearId,
          offeringId: offering.id,
          courseId: course.id,
          programmeStructureId: offering.programmeStructureId ?? null,
          collegeTypeId: effectiveCollegeTypeId,
          managementTypeId: college.managementTypeId,
          minorityStatus: Boolean(college.minorityStatus),
          minorityTypeId: college.minorityTypeId,
          district: college.district,
          allowDraftForPreview: true,
        });
        if (res.policyVersion) {
          bucket.samplePolicy = {
            policySetName: res.policyVersion.policySet?.name || 'Matched Policy',
            policySetCode: res.policyVersion.policySet?.code || '',
            versionNumber: res.policyVersion.versionNumber,
            status: res.policyVersion.status,
            roundingMethod: res.policyVersion.roundingMethod,
          };
        }
      }

      bucket.offerings.push({
        offeringPublicId: offering.publicId,
        collegePublicId: college.publicId,
        collegeCode: college.collegeCode,
        collegeName: college.name,
        collegeTypeCode: ctCode,
        managementTypeName: mtName,
        minorityStatus: Boolean(college.minorityStatus),
        district: college.district,
        courseCode: course.programmeCode,
        courseName: course.programmeName,
        isSelfFinancing: Boolean(offering.isSelfFinancing),
        canToggleSelfFinancing: isAided,
        sanctionedIntake: matrix
          ? matrix.sanctionedIntake
          : offering.sanctionedSeats ?? (intake ? intake.effectiveTotalIntake : null),
        matrixStatus: matrix ? matrix.status : null,
        matrixPublicId: matrix ? matrix.publicId : null,
        totalAllocatedSeats: matrix ? matrix.grandTotal : null,
        patternCode:
          (matrix?.calculationSnapshot?.patternCode as string | undefined) ?? null,
        savedAllocations: (matrix?.details ?? [])
          .sort((a, b) => a.allocationSequence - b.allocationSequence)
          .map((d) => ({
            categoryCode: d.subcategory?.code || d.category?.code || d.poolCode,
            poolCode: d.poolCode,
            poolName: d.poolName,
            seatType: d.seatType,
            percentageApplied:
              d.percentageApplied !== null ? Number(d.percentageApplied) : null,
            allocatedSeatCount: d.allocatedSeatCount,
          })),
      });
    }

    return Array.from(grouped.values())
      .sort((a, b) => a.order - b.order)
      .map((g) => ({
        groupKey: g.groupKey,
        title: g.title,
        subtitle: g.subtitle,
        badge: g.badge,
        collegeCount: g.collegeIds.size,
        offeringCount: g.offerings.length,
        offeringPublicIds: g.offeringPublicIds,
        managementTypes: Array.from(g.managementTypes),
        generatedCount: g.generatedCount,
        needsReviewCount: g.needsReviewCount,
        publishedCount: g.publishedCount,
        missingIntakeCount: g.missingIntakeCount,
        matchedPolicy: g.samplePolicy,
        offerings: g.offerings.sort(
          (a, b) =>
            a.collegeName.localeCompare(b.collegeName) ||
            a.courseName.localeCompare(b.courseName),
        ),
      }));
  }

  // =========================================================================
  // DIRECT PER-OFFERING SEAT MATRIX SAVE & APPROVE
  // =========================================================================

  async saveOfferingSeatMatrix(
    cyclePublicId: string,
    dto: SaveOfferingSeatMatrixDto,
    actor: AuthenticatedUser,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);

    const offering = await this.offeringModel.findOne({
      where: { publicId: dto.offeringPublicId },
      include: [
        {
          model: CollegeCourse,
          required: true,
          include: [College, Course],
        },
      ],
    });
    if (!offering) {
      throw new NotFoundException('College-course offering not found.');
    }

    const regularTotal = dto.allocations
      .filter((a) => a.seatType === SeatType.REGULAR)
      .reduce((sum, a) => sum + Number(a.allocatedSeatCount || 0), 0);
    const additionalTotal = dto.allocations
      .filter((a) => a.seatType === SeatType.ADDITIONAL)
      .reduce((sum, a) => sum + Number(a.allocatedSeatCount || 0), 0);

    if (regularTotal !== dto.sanctionedIntake) {
      throw new BadRequestException(
        `Regular seats total (${regularTotal}) must equal the University Approved Seat Count (${dto.sanctionedIntake}).`,
      );
    }

    const allCategories = await this.categoryModel.findAll();
    const catByCode = new Map<string, ReservationCategory>();
    for (const c of allCategories) {
      catByCode.set(c.code.trim().toUpperCase(), c);
    }
    const openFallback = catByCode.get('OPEN') ?? allCategories[0];
    if (!openFallback) {
      throw new BadRequestException('Reservation categories are not seeded in the database.');
    }

    const resultMatrix = await this.sequelize.transaction(async (transaction) => {
      // 1. Update self-financing flag and sanctionedSeats on offering
      let offeringDirty = false;
      if (dto.isSelfFinancing !== undefined && offering.isSelfFinancing !== dto.isSelfFinancing) {
        offering.isSelfFinancing = dto.isSelfFinancing;
        offeringDirty = true;
      }
      if (offering.sanctionedSeats !== dto.sanctionedIntake) {
        offering.sanctionedSeats = dto.sanctionedIntake;
        offeringDirty = true;
      }
      if (offeringDirty) {
        offering.updatedBy = actor.id;
        await offering.save({ transaction });
      }

      // 2. Sync CourseIntake record with University Approved Seat Count
      const existingIntake = await this.intakeModel.findOne({
        where: { collegeCourseOfferingId: offering.id },
        order: [['versionNumber', 'DESC']],
        transaction,
      });

      let intakeRecord: CourseIntake;
      if (existingIntake) {
        existingIntake.sanctionedIntake = dto.sanctionedIntake;
        existingIntake.approvedAdditionalIntake = 0;
        existingIntake.effectiveTotalIntake = dto.sanctionedIntake;
        existingIntake.status = CourseIntakeStatus.APPROVED;
        existingIntake.approvedBy = actor.id;
        existingIntake.approvedAt = new Date();
        if (dto.remarks) existingIntake.remarks = dto.remarks.trim();
        existingIntake.updatedBy = actor.id;
        intakeRecord = await existingIntake.save({ transaction });
      } else {
        intakeRecord = await this.intakeModel.create(
          {
            collegeCourseOfferingId: offering.id,
            sanctionedIntake: dto.sanctionedIntake,
            approvedAdditionalIntake: 0,
            effectiveTotalIntake: dto.sanctionedIntake,
            status: CourseIntakeStatus.APPROVED,
            versionNumber: 1,
            approvedBy: actor.id,
            approvedAt: new Date(),
            remarks: dto.remarks?.trim() || 'University approved seat count entered in Seat Matrix',
            createdBy: actor.id,
            updatedBy: actor.id,
          } as unknown as CourseIntake,
          { transaction },
        );
      }

      // 3. Supersede any previous current SeatMatrix for (cycle, offering)
      const priorCurrent = await this.matrixModel.findOne({
        where: {
          admissionCycleId: cycle.id,
          courseOfferingId: offering.id,
          isCurrent: true,
        },
        order: [['matrixVersion', 'DESC']],
        transaction,
      });
      const nextVersion = priorCurrent ? priorCurrent.matrixVersion + 1 : 1;
      if (priorCurrent) {
        priorCurrent.isCurrent = false;
        priorCurrent.status = SeatMatrixStatus.SUPERSEDED;
        await priorCurrent.save({ transaction });
      }

      const approve = Boolean(dto.approveAndPublish);
      const now = new Date();
      const targetStatus = approve
        ? SeatMatrixStatus.PUBLISHED
        : SeatMatrixStatus.GENERATED;

      const created = await this.matrixModel.create(
        {
          seatMatrixBatchId: null,
          admissionCycleId: cycle.id,
          admissionTypeId: cycle.admissionTypeId,
          courseOfferingId: offering.id,
          courseIntakeId: intakeRecord.id,
          intakeVersion: intakeRecord.versionNumber,
          policyVersionId: null,
          sanctionedIntake: dto.sanctionedIntake,
          regularSeatTotal: regularTotal,
          additionalSeatTotal: additionalTotal,
          grandTotal: regularTotal + additionalTotal,
          matrixVersion: nextVersion,
          supersedesMatrixId: priorCurrent?.id ?? null,
          isCurrent: true,
          status: targetStatus,
          validationIssues: null,
          calculationSnapshot: {
            mode: 'DIRECT_SUGGEST_AND_APPROVE',
            patternCode: dto.patternCode ?? null,
            remarks: dto.remarks?.trim() || null,
          },
          generatedAt: now,
          approvedBy: approve ? actor.id : null,
          approvedAt: approve ? now : null,
          publishedBy: approve ? actor.id : null,
          publishedAt: approve ? now : null,
        } as unknown as SeatMatrix,
        { transaction },
      );

      // 4. Create SeatMatrixDetail rows
      const detailRows = dto.allocations.map((row, idx) => {
        const matched = catByCode.get(row.categoryCode.trim().toUpperCase()) ?? openFallback;
        const isSub = matched.parentId !== null;
        const categoryId = isSub ? matched.parentId! : matched.id;
        const subcategoryId = isSub ? matched.id : null;

        return {
          seatMatrixId: created.id,
          poolCode: row.poolCode.trim().toUpperCase(),
          poolName: row.poolName.trim(),
          reservationCategoryId: categoryId,
          reservationSubcategoryId: subcategoryId,
          seatType: row.seatType,
          calculationBase: String(dto.sanctionedIntake),
          percentageApplied:
            row.percentageApplied !== undefined ? String(row.percentageApplied) : null,
          unroundedValue: String(row.allocatedSeatCount),
          allocatedSeatCount: row.allocatedSeatCount,
          roundingAdjustment: '0',
          allocationSequence: idx + 1,
          policyRuleReference: dto.patternCode ?? 'MANUAL_ENTRY',
          explanation: row.percentageApplied
            ? `${row.percentageApplied}% of ${dto.sanctionedIntake} -> ${row.allocatedSeatCount} seats`
            : `Manual allocation: ${row.allocatedSeatCount} seats`,
        };
      });

      if (detailRows.length > 0) {
        await this.detailModel.bulkCreate(
          detailRows as unknown as SeatMatrixDetail[],
          { transaction },
        );
      }

      await this.historyModel.create(
        {
          seatMatrixId: created.id,
          fromStatus: priorCurrent?.status ?? null,
          toStatus: targetStatus,
          changedBy: actor.id,
          remarks:
            dto.remarks?.trim() ||
            (approve
              ? 'Seat matrix configured and approved/published by admin.'
              : 'Seat matrix draft saved by admin.'),
        } as unknown as SeatMatrixStatusHistory,
        { transaction },
      );

      return created;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: dto.approveAndPublish
        ? 'SEAT_MATRIX_DIRECT_APPROVE_PUBLISH'
        : 'SEAT_MATRIX_DIRECT_SAVE',
      module: 'reservation_seat_matrix',
      resourceType: 'seat_matrix',
      resourcePublicId: resultMatrix.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        offeringPublicId: offering.publicId,
        sanctionedIntake: dto.sanctionedIntake,
        regularTotal,
        additionalTotal,
        patternCode: dto.patternCode ?? null,
        status: resultMatrix.status,
      },
    });

    return {
      publicId: resultMatrix.publicId,
      status: resultMatrix.status,
      sanctionedIntake: resultMatrix.sanctionedIntake,
      regularSeatTotal: resultMatrix.regularSeatTotal,
      additionalSeatTotal: resultMatrix.additionalSeatTotal,
      grandTotal: resultMatrix.grandTotal,
      matrixVersion: resultMatrix.matrixVersion,
    };
  }

  // =========================================================================
  // AUTO-GENERATE SEAT MATRICES BY COLLEGE & COURSE (LIKE INDEX GENERATION)
  // =========================================================================

  async autoGenerateSeatMatrices(
    cyclePublicId: string,
    dto: AutoGenerateSeatMatrixDto,
    actor: AuthenticatedUser,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);

    const offerings = await this.offeringModel.findAll({
      where: {
        academicYearId: cycle.academicYearId,
        offeringStatus: OfferingStatus.ACTIVE,
        [Op.or]: [
          { admissionTypeId: cycle.admissionTypeId },
          { admissionTypeId: null },
        ],
      },
      include: [
        {
          model: CollegeCourse,
          required: true,
          include: [
            { model: College, include: [CollegeType, ManagementType] },
            { model: Course },
          ],
        },
      ],
    });

    const filtered = offerings.filter((o) => {
      const col = o.collegeCourse?.college;
      const crs = o.collegeCourse?.course;
      if (!col || !crs) return false;
      if (dto.collegePublicId && col.publicId !== dto.collegePublicId) return false;
      if (dto.coursePublicId && crs.publicId !== dto.coursePublicId) return false;
      if (dto.courseCode && crs.programmeCode !== dto.courseCode) return false;
      return true;
    });

    const offeringIds = filtered.map((o) => o.id);
    const intakes =
      offeringIds.length > 0
        ? await this.intakeModel.findAll({
            where: {
              collegeCourseOfferingId: { [Op.in]: offeringIds },
              status: {
                [Op.in]: [CourseIntakeStatus.APPROVED, CourseIntakeStatus.PUBLISHED],
              },
            },
            order: [['versionNumber', 'DESC']],
          })
        : [];
    const intakeByOfferingId = new Map<number, CourseIntake>();
    for (const i of intakes) {
      if (!intakeByOfferingId.has(i.collegeCourseOfferingId)) {
        intakeByOfferingId.set(i.collegeCourseOfferingId, i);
      }
    }

    const PATTERNS: Record<
      string,
      Array<{ categoryCode: string; poolCode: string; poolName: string; pct: number }>
    > = {
      GOVT_GENERAL: [
        { categoryCode: 'OPEN', poolCode: 'OPEN_MERIT', poolName: 'Open Merit', pct: 60 },
        { categoryCode: 'ETB', poolCode: 'SEBC_ETB', poolName: 'SEBC — ETB', pct: 8 },
        { categoryCode: 'MU', poolCode: 'SEBC_MU', poolName: 'SEBC — Muslim', pct: 7 },
        { categoryCode: 'LC', poolCode: 'SEBC_LC', poolName: 'SEBC — LC', pct: 1 },
        { categoryCode: 'OBX', poolCode: 'SEBC_OBX', poolName: 'SEBC — OBX', pct: 1 },
        { categoryCode: 'OBH', poolCode: 'SEBC_OBH', poolName: 'SEBC — OBH', pct: 3 },
        { categoryCode: 'SC', poolCode: 'SC', poolName: 'Scheduled Caste (SC)', pct: 15 },
        { categoryCode: 'ST', poolCode: 'ST', poolName: 'Scheduled Tribe (ST)', pct: 5 },
      ],
      GOVT_WAYANAD: [
        { categoryCode: 'OPEN', poolCode: 'OPEN_MERIT', poolName: 'Open Merit', pct: 60 },
        { categoryCode: 'ETB', poolCode: 'SEBC_ETB', poolName: 'SEBC — ETB', pct: 8 },
        { categoryCode: 'MU', poolCode: 'SEBC_MU', poolName: 'SEBC — Muslim', pct: 7 },
        { categoryCode: 'LC', poolCode: 'SEBC_LC', poolName: 'SEBC — LC', pct: 1 },
        { categoryCode: 'OBX', poolCode: 'SEBC_OBX', poolName: 'SEBC — OBX', pct: 1 },
        { categoryCode: 'OBH', poolCode: 'SEBC_OBH', poolName: 'SEBC — OBH', pct: 3 },
        { categoryCode: 'SC', poolCode: 'SC', poolName: 'Scheduled Caste (SC)', pct: 5 },
        { categoryCode: 'ST', poolCode: 'ST', poolName: 'Scheduled Tribe (ST)', pct: 15 },
      ],
      AIDED_NON_MINORITY: [
        { categoryCode: 'OPEN', poolCode: 'OPEN_MERIT', poolName: 'Open Merit', pct: 50 },
        { categoryCode: 'SC', poolCode: 'SC', poolName: 'Scheduled Caste (SC)', pct: 15 },
        { categoryCode: 'ST', poolCode: 'ST', poolName: 'Scheduled Tribe (ST)', pct: 5 },
        { categoryCode: 'COMMUNITY', poolCode: 'COMMUNITY', poolName: 'Community Quota', pct: 10 },
        { categoryCode: 'MANAGEMENT', poolCode: 'MANAGEMENT', poolName: 'Management Quota', pct: 20 },
      ],
      AIDED_MINORITY: [
        { categoryCode: 'OPEN', poolCode: 'OPEN_MERIT', poolName: 'Open Merit', pct: 50 },
        { categoryCode: 'SC', poolCode: 'SC', poolName: 'Scheduled Caste (SC)', pct: 15 },
        { categoryCode: 'ST', poolCode: 'ST', poolName: 'Scheduled Tribe (ST)', pct: 5 },
        { categoryCode: 'COMMUNITY', poolCode: 'COMMUNITY', poolName: 'Minority Community Quota', pct: 20 },
        { categoryCode: 'MANAGEMENT', poolCode: 'MANAGEMENT', poolName: 'Management Quota', pct: 10 },
      ],
      SELF_FINANCING: [
        { categoryCode: 'OPEN', poolCode: 'MERIT_OPEN', poolName: 'Merit — Open Merit', pct: 30 },
        { categoryCode: 'ETB', poolCode: 'MERIT_ETB', poolName: 'Merit — SEBC ETB', pct: 4 },
        { categoryCode: 'MU', poolCode: 'MERIT_MU', poolName: 'Merit — SEBC Muslim', pct: 3.5 },
        { categoryCode: 'LC', poolCode: 'MERIT_LC', poolName: 'Merit — SEBC LC', pct: 0.5 },
        { categoryCode: 'OBX', poolCode: 'MERIT_OBX', poolName: 'Merit — SEBC OBX', pct: 0.5 },
        { categoryCode: 'OBH', poolCode: 'MERIT_OBH', poolName: 'Merit — SEBC OBH', pct: 1.5 },
        { categoryCode: 'SC', poolCode: 'MERIT_SC', poolName: 'Merit — SC', pct: 7.5 },
        { categoryCode: 'ST', poolCode: 'MERIT_ST', poolName: 'Merit — ST', pct: 2.5 },
        { categoryCode: 'MANAGEMENT', poolCode: 'MANAGEMENT', poolName: 'Management Quota (50%)', pct: 50 },
      ],
    };

    let generatedCount = 0;
    let skippedNoSeatsCount = 0;
    const skippedOfferings: string[] = [];

    for (const offering of filtered) {
      const col = offering.collegeCourse.college;
      const crs = offering.collegeCourse.course;
      const intake = intakeByOfferingId.get(offering.id);
      const totalSeats = offering.sanctionedSeats ?? intake?.effectiveTotalIntake ?? 0;

      if (!totalSeats || totalSeats < 1) {
        skippedNoSeatsCount += 1;
        skippedOfferings.push(`${col.name} — ${crs.programmeName}`);
        continue;
      }

      const ctCode = (col.collegeType?.code || '').toUpperCase();
      let patternCode = 'GOVT_GENERAL';
      if (ctCode === 'UNAIDED' || offering.isSelfFinancing) {
        patternCode = 'SELF_FINANCING';
      } else if (ctCode === 'AIDED') {
        patternCode = col.minorityStatus ? 'AIDED_MINORITY' : 'AIDED_NON_MINORITY';
      } else if (col.district?.toLowerCase().includes('wayanad')) {
        patternCode = 'GOVT_WAYANAD';
      }

      const shares = PATTERNS[patternCode] ?? PATTERNS.GOVT_GENERAL;
      const exact = shares.map((s, idx) => {
        const raw = (totalSeats * s.pct) / 100;
        const fl = Math.floor(raw);
        return { ...s, idx, floor: fl, frac: raw - fl };
      });
      let rem = totalSeats - exact.reduce((acc, x) => acc + x.floor, 0);
      const byRem = [...exact].sort((a, b) => b.frac - a.frac || a.idx - b.idx);
      for (const item of byRem) {
        if (rem <= 0) break;
        item.floor += 1;
        rem -= 1;
      }

      const allocations: Array<{
        categoryCode: string;
        poolCode: string;
        poolName: string;
        seatType: SeatType;
        percentageApplied?: number;
        allocatedSeatCount: number;
      }> = exact
        .sort((a, b) => a.idx - b.idx)
        .map((x) => ({
          categoryCode: x.categoryCode,
          poolCode: x.poolCode,
          poolName: x.poolName,
          seatType: SeatType.REGULAR,
          percentageApplied: x.pct,
          allocatedSeatCount: x.floor,
        }));

      // Default 2 Sports Quota additional seats per course (editable by Admin in Seat Matrix; excluded from CAP Allotment)
      allocations.push({
        categoryCode: 'SPORTS',
        poolCode: 'SPORTS',
        poolName: 'Sports Quota',
        seatType: SeatType.ADDITIONAL,
        allocatedSeatCount: 2,
      });

      await this.saveOfferingSeatMatrix(
        cyclePublicId,
        {
          offeringPublicId: offering.publicId,
          sanctionedIntake: totalSeats,
          patternCode,
          isSelfFinancing: patternCode === 'SELF_FINANCING',
          approveAndPublish: true,
          remarks: `Auto-generated (${patternCode}) from ${totalSeats} course seats`,
          allocations,
        },
        actor,
        expectedAdmissionTypeId,
      );
      generatedCount += 1;
    }

    return {
      totalOfferings: filtered.length,
      generatedCount,
      skippedNoSeatsCount,
      skippedOfferings: skippedOfferings.slice(0, 20),
    };
  }

  // =========================================================================
  // GENERATE SEAT MATRIX BATCH (PREVIEW OR OFFICIAL)
  // =========================================================================

  async generateBatch(
    cyclePublicId: string,
    dto: GenerateSeatMatrixBatchDto,
    actor: AuthenticatedUser,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    const mode = dto.generationMode ?? SeatMatrixGenerationMode.PREVIEW;

    const offeringWhere: Record<string, unknown> = {
      academicYearId: cycle.academicYearId,
      offeringStatus: OfferingStatus.ACTIVE,
      [Op.or]: [
        { admissionTypeId: cycle.admissionTypeId },
        { admissionTypeId: null },
      ],
    };
    if (dto.offeringPublicIds && dto.offeringPublicIds.length > 0) {
      offeringWhere.publicId = { [Op.in]: dto.offeringPublicIds };
    }

    const offerings = await this.offeringModel.findAll({
      where: offeringWhere,
      include: [
        {
          model: CollegeCourse,
          required: true,
          include: [
            { model: College, include: [CollegeType, ManagementType] },
            { model: Course },
          ],
        },
      ],
    });

    const batchNumber = `SM-${cycle.code}-${Date.now().toString().slice(-6)}`;
    const batch = await this.batchModel.create({
      admissionCycleId: cycle.id,
      admissionTypeId: cycle.admissionTypeId,
      batchNumber,
      generationMode: mode,
      status: SeatMatrixBatchStatus.RUNNING,
      totalOfferings: offerings.length,
      startedAt: new Date(),
      createdBy: actor.id,
    } as unknown as SeatMatrixBatch);

    let generatedCount = 0;
    let needsReviewCount = 0;
    let failedCount = 0;

    const unaidedCollegeType = await this.collegeTypeModel.findOne({
      where: { code: 'UNAIDED' },
    });

    for (const offering of offerings) {
      try {
        const college = offering.collegeCourse?.college;
        const course = offering.collegeCourse?.course;
        if (!college || !course) {
          failedCount++;
          continue;
        }

        // Load ONLY APPROVED or PUBLISHED sanctioned intake
        const approvedIntake = await this.intakeModel.findOne({
          where: {
            collegeCourseOfferingId: offering.id,
            status: { [Op.in]: [CourseIntakeStatus.APPROVED, CourseIntakeStatus.PUBLISHED] },
          },
          order: [['versionNumber', 'DESC']],
        });

        // Self-financing courses offered inside Aided colleges use the Self-Financing (UNAIDED) policy pattern
        const effectiveCollegeTypeId =
          offering.isSelfFinancing && unaidedCollegeType
            ? unaidedCollegeType.id
            : college.collegeTypeId;

        // Resolve applicable policy
        const resolution = await this.policyService.resolvePolicyForOffering({
          admissionTypeId: cycle.admissionTypeId,
          admissionCycleId: cycle.id,
          academicYearId: cycle.academicYearId,
          offeringId: offering.id,
          courseId: course.id,
          programmeStructureId: offering.programmeStructureId ?? null,
          collegeTypeId: effectiveCollegeTypeId,
          managementTypeId: college.managementTypeId,
          minorityStatus: Boolean(college.minorityStatus),
          minorityTypeId: college.minorityTypeId,
          district: college.district,
          allowDraftForPreview: mode === SeatMatrixGenerationMode.PREVIEW,
        });

        // Version increment (never overwrite published matrix)
        const priorCurrent = await this.matrixModel.findOne({
          where: {
            admissionCycleId: cycle.id,
            courseOfferingId: offering.id,
            isCurrent: true,
          },
          order: [['matrixVersion', 'DESC']],
        });
        const nextVersion = priorCurrent ? priorCurrent.matrixVersion + 1 : 1;

        const issues: string[] = [];
        if (!approvedIntake) {
          issues.push('No APPROVED or PUBLISHED sanctioned intake found for this offering.');
        }
        if (resolution.conflict && resolution.conflictMessage) {
          issues.push(resolution.conflictMessage);
        } else if (!resolution.policyVersion) {
          issues.push('No applicable reservation policy version matched this offering.');
        }

        let matrixStatus =
          mode === SeatMatrixGenerationMode.PREVIEW
            ? SeatMatrixStatus.PREVIEW
            : SeatMatrixStatus.GENERATED;
        let regularTotal = 0;
        let additionalTotal = 0;
        let grandTotal = 0;
        let detailsToInsert: Array<Record<string, unknown>> = [];

        if (approvedIntake && resolution.policyVersion && !resolution.conflict) {
          const calcInput = this.policyService.toCalcPolicyInput(resolution.policyVersion);
          const calcOutput = this.calcService.calculate(approvedIntake.sanctionedIntake, calcInput);

          regularTotal = calcOutput.regularSeatTotal;
          additionalTotal = calcOutput.additionalSeatTotal;
          grandTotal = calcOutput.grandTotal;
          issues.push(...calcOutput.validationIssues);

          if (calcOutput.status === SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION) {
            matrixStatus = SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION;
          } else if (calcOutput.status === SeatMatrixStatus.NEEDS_REVIEW || issues.length > 0) {
            matrixStatus = SeatMatrixStatus.NEEDS_REVIEW;
          } else {
            matrixStatus =
              mode === SeatMatrixGenerationMode.PREVIEW
                ? SeatMatrixStatus.PREVIEW
                : SeatMatrixStatus.GENERATED;
          }

          detailsToInsert = calcOutput.details.map((d) => ({
            poolCode: d.poolCode,
            poolName: d.poolName,
            reservationCategoryId: d.reservationCategoryId,
            reservationSubcategoryId: d.reservationSubcategoryId,
            seatType: d.seatType,
            calculationBase: d.calculationBase.toFixed(4),
            percentageApplied: d.percentageApplied !== null ? d.percentageApplied.toFixed(4) : null,
            unroundedValue: d.unroundedValue.toFixed(4),
            allocatedSeatCount: d.allocatedSeatCount,
            roundingAdjustment: d.roundingAdjustment.toFixed(4),
            allocationSequence: d.allocationSequence,
            policyRuleReference: d.policyRuleReference,
            explanation: d.explanation,
          }));
        } else {
          matrixStatus = SeatMatrixStatus.NEEDS_REVIEW;
        }

        await this.sequelize.transaction(async (transaction) => {
          if (priorCurrent && mode === SeatMatrixGenerationMode.OFFICIAL) {
            await priorCurrent.update(
              {
                isCurrent: false,
                status:
                  priorCurrent.status === SeatMatrixStatus.PUBLISHED
                    ? SeatMatrixStatus.PUBLISHED
                    : SeatMatrixStatus.SUPERSEDED,
              },
              { transaction },
            );
          }

          const createdMatrix = await this.matrixModel.create(
            {
              seatMatrixBatchId: batch.id,
              admissionCycleId: cycle.id,
              admissionTypeId: cycle.admissionTypeId,
              courseOfferingId: offering.id,
              courseIntakeId: approvedIntake?.id ?? null,
              intakeVersion: approvedIntake?.versionNumber ?? null,
              policyVersionId: resolution.policyVersion?.id ?? null,
              sanctionedIntake: approvedIntake?.sanctionedIntake ?? 0,
              regularSeatTotal: regularTotal,
              additionalSeatTotal: additionalTotal,
              grandTotal,
              matrixVersion: nextVersion,
              supersedesMatrixId: priorCurrent?.id ?? null,
              isCurrent: mode === SeatMatrixGenerationMode.OFFICIAL || !priorCurrent,
              status: matrixStatus,
              validationIssues: issues.length > 0 ? issues : null,
              calculationSnapshot: {
                resolutionTrace: resolution.trace,
                roundingMethod: resolution.policyVersion?.roundingMethod ?? null,
                mode,
              },
              generatedAt: new Date(),
            } as unknown as SeatMatrix,
            { transaction },
          );

          if (detailsToInsert.length > 0) {
            await this.detailModel.bulkCreate(
              detailsToInsert.map((d) => ({
                ...d,
                seatMatrixId: createdMatrix.id,
              })) as unknown as SeatMatrixDetail[],
              { transaction },
            );
          }

          await this.historyModel.create(
            {
              seatMatrixId: createdMatrix.id,
              fromStatus: null,
              toStatus: matrixStatus,
              actorUserId: actor.id,
              remarks: `Generated in batch ${batchNumber} (${mode})`,
              changedAt: new Date(),
            } as unknown as SeatMatrixStatusHistory,
            { transaction },
          );
        });

        if (
          matrixStatus === SeatMatrixStatus.GENERATED ||
          matrixStatus === SeatMatrixStatus.PREVIEW
        ) {
          generatedCount++;
        } else {
          needsReviewCount++;
        }
      } catch {
        failedCount++;
      }
    }

    const finalBatchStatus =
      failedCount > 0 && generatedCount === 0
        ? SeatMatrixBatchStatus.FAILED
        : needsReviewCount > 0
          ? SeatMatrixBatchStatus.NEEDS_REVIEW
          : SeatMatrixBatchStatus.COMPLETED;

    await batch.update({
      status: finalBatchStatus,
      generatedCount,
      needsReviewCount,
      failedCount,
      completedAt: new Date(),
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SEAT_MATRIX_BATCH_GENERATED',
      module: 'seat_matrix',
      resourceType: 'seat_matrix_batch',
      resourcePublicId: batch.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        batchNumber,
        mode,
        totalOfferings: offerings.length,
        generatedCount,
        needsReviewCount,
        failedCount,
      },
    });

    return this.getBatch(batch.publicId);
  }

  async listBatches(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    return this.batchModel.findAll({
      where: { admissionCycleId: cycle.id },
      order: [['createdAt', 'DESC']],
    });
  }

  async getBatch(batchPublicId: string) {
    const batch = await this.batchModel.findOne({
      where: { publicId: batchPublicId },
      include: [
        { model: AdmissionCycle, include: [AdmissionType, AcademicYear] },
        {
          model: SeatMatrix,
          include: [
            {
              model: CollegeCourseOffering,
              include: [
                {
                  model: CollegeCourse,
                  include: [
                    { model: College, include: [CollegeType, ManagementType] },
                    { model: Course },
                  ],
                },
              ],
            },
            { model: ReservationPolicyVersion, include: [ReservationPolicySet] },
          ],
        },
      ],
    });
    if (!batch) throw new NotFoundException('Seat matrix batch not found.');
    return batch;
  }

  async listMatricesForCycle(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    const matrices = await this.matrixModel.findAll({
      where: { admissionCycleId: cycle.id, isCurrent: true },
      include: [
        {
          model: CollegeCourseOffering,
          include: [
            {
              model: CollegeCourse,
              include: [
                { model: College, include: [CollegeType, ManagementType] },
                { model: Course },
              ],
            },
          ],
        },
        { model: ReservationPolicyVersion, include: [ReservationPolicySet] },
        {
          model: SeatMatrixDetail,
          include: [
            { model: ReservationCategory, as: 'category' },
            { model: ReservationCategory, as: 'subcategory' },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    return {
      cycle: {
        publicId: cycle.publicId,
        code: cycle.code,
        name: cycle.name,
        admissionType: cycle.admissionType?.code,
      },
      summary: {
        totalMatrices: matrices.length,
        publishedCount: matrices.filter((m) => m.status === SeatMatrixStatus.PUBLISHED).length,
        needsReviewCount: matrices.filter(
          (m) =>
            m.status === SeatMatrixStatus.NEEDS_REVIEW ||
            m.status === SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION,
        ).length,
        totalSanctionedIntake: matrices.reduce((s, m) => s + m.sanctionedIntake, 0),
        totalRegularSeats: matrices.reduce((s, m) => s + m.regularSeatTotal, 0),
        totalAdditionalSeats: matrices.reduce((s, m) => s + m.additionalSeatTotal, 0),
        totalGrandCapacity: matrices.reduce((s, m) => s + m.grandTotal, 0),
      },
      items: matrices,
    };
  }

  async getMatrixDetail(matrixPublicId: string) {
    const matrix = await this.matrixModel.findOne({
      where: { publicId: matrixPublicId },
      include: [
        { model: AdmissionCycle, include: [AdmissionType, AcademicYear] },
        {
          model: CollegeCourseOffering,
          include: [
            {
              model: CollegeCourse,
              include: [
                { model: College, include: [CollegeType, ManagementType] },
                { model: Course },
              ],
            },
          ],
        },
        { model: ReservationPolicyVersion, include: [ReservationPolicySet] },
        {
          model: SeatMatrixDetail,
          include: [
            { model: ReservationCategory, as: 'category' },
            { model: ReservationCategory, as: 'subcategory' },
          ],
        },
        { model: SeatMatrixAdjustment },
        { model: SeatMatrixStatusHistory },
        { model: SeatMatrixAcknowledgement },
      ],
    });
    if (!matrix) throw new NotFoundException('Seat matrix not found.');
    return matrix;
  }

  // =========================================================================
  // BATCH WORKFLOW: SUBMIT -> APPROVE -> PUBLISH
  // =========================================================================

  async submitBatch(batchPublicId: string, _dto: PolicyActionRemarksDto, actor: AuthenticatedUser) {
    const batch = await this.getBatch(batchPublicId);
    if (batch.generationMode !== SeatMatrixGenerationMode.OFFICIAL) {
      throw new BadRequestException('Preview batches cannot be submitted. Generate an OFFICIAL batch.');
    }
    const blocking = (batch.matrices ?? []).filter((m) =>
      [
        SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION,
        SeatMatrixStatus.NEEDS_REVIEW,
        SeatMatrixStatus.FAILED,
      ].includes(m.status),
    );
    if (blocking.length > 0) {
      throw new BadRequestException(
        `${blocking.length} seat matrix record(s) require review or rounding policy configuration before submission.`,
      );
    }

    await this.sequelize.transaction(async (transaction) => {
      await batch.update({ status: SeatMatrixBatchStatus.SUBMITTED }, { transaction });
      await this.matrixModel.update(
        { status: SeatMatrixStatus.SUBMITTED },
        { where: { seatMatrixBatchId: batch.id }, transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SEAT_MATRIX_BATCH_SUBMITTED',
      module: 'seat_matrix',
      resourceType: 'seat_matrix_batch',
      resourcePublicId: batch.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { batchNumber: batch.batchNumber },
    });

    return this.getBatch(batchPublicId);
  }

  async approveBatch(batchPublicId: string, _dto: PolicyActionRemarksDto, actor: AuthenticatedUser) {
    const batch = await this.getBatch(batchPublicId);
    if (batch.status !== SeatMatrixBatchStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED batches can be approved.');
    }
    if (batch.createdBy && batch.createdBy === actor.id && !actor.roles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException('Separation of duties: batch creator cannot approve their own batch.');
    }

    const now = new Date();
    await this.sequelize.transaction(async (transaction) => {
      await batch.update(
        { status: SeatMatrixBatchStatus.APPROVED, approvedBy: actor.id, approvedAt: now },
        { transaction },
      );
      await this.matrixModel.update(
        { status: SeatMatrixStatus.APPROVED, approvedBy: actor.id, approvedAt: now },
        { where: { seatMatrixBatchId: batch.id }, transaction },
      );
    });

    return this.getBatch(batchPublicId);
  }

  async publishBatch(batchPublicId: string, _dto: PolicyActionRemarksDto, actor: AuthenticatedUser) {
    const batch = await this.getBatch(batchPublicId);
    if (batch.status !== SeatMatrixBatchStatus.APPROVED) {
      throw new BadRequestException('Only APPROVED batches can be published.');
    }

    const now = new Date();
    await this.sequelize.transaction(async (transaction) => {
      await batch.update(
        { status: SeatMatrixBatchStatus.PUBLISHED, publishedBy: actor.id, publishedAt: now },
        { transaction },
      );
      await this.matrixModel.update(
        { status: SeatMatrixStatus.PUBLISHED, publishedBy: actor.id, publishedAt: now },
        { where: { seatMatrixBatchId: batch.id }, transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SEAT_MATRIX_BATCH_PUBLISHED',
      module: 'seat_matrix',
      resourceType: 'seat_matrix_batch',
      resourcePublicId: batch.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { batchNumber: batch.batchNumber },
    });

    return this.getBatch(batchPublicId);
  }

  // =========================================================================
  // CONTROLLED MANUAL ADJUSTMENT (REQUEST + APPROVE)
  // =========================================================================

  async requestAdjustment(
    matrixPublicId: string,
    dto: RequestSeatMatrixAdjustmentDto,
    actor: AuthenticatedUser,
  ) {
    const matrix = await this.getMatrixDetail(matrixPublicId);
    if (matrix.status === SeatMatrixStatus.PUBLISHED) {
      throw new BadRequestException(
        'Published seat matrices are immutable. Generate a new matrix version for official amendments.',
      );
    }

    const detail = (matrix.details ?? []).find((d) => d.publicId === dto.detailPublicId);
    if (!detail) throw new NotFoundException('Seat matrix detail row not found.');

    const adj = await this.adjustmentModel.create({
      seatMatrixId: matrix.id,
      seatMatrixDetailId: detail.id,
      previousCount: detail.allocatedSeatCount,
      newCount: dto.newCount,
      adjustmentReason: dto.adjustmentReason.trim(),
      supportingOrderReference: dto.supportingOrderReference.trim(),
      status: SeatMatrixAdjustmentStatus.PENDING,
      requestedBy: actor.id,
    } as unknown as SeatMatrixAdjustment);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SEAT_MATRIX_ADJUSTMENT_REQUESTED',
      module: 'seat_matrix',
      resourceType: 'seat_matrix_adjustment',
      resourcePublicId: adj.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        matrixPublicId,
        previousCount: detail.allocatedSeatCount,
        newCount: dto.newCount,
        orderRef: dto.supportingOrderReference,
      },
    });

    return adj;
  }

  async decideAdjustment(
    matrixPublicId: string,
    adjustmentPublicId: string,
    dto: DecideAdjustmentDto,
    actor: AuthenticatedUser,
  ) {
    const matrix = await this.getMatrixDetail(matrixPublicId);
    const adj = await this.adjustmentModel.findOne({
      where: { publicId: adjustmentPublicId, seatMatrixId: matrix.id },
      include: [SeatMatrixDetail],
    });
    if (!adj) throw new NotFoundException('Adjustment request not found.');
    if (adj.status !== SeatMatrixAdjustmentStatus.PENDING) {
      throw new BadRequestException('Adjustment request has already been decided.');
    }
    if (adj.requestedBy === actor.id && !actor.roles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException('Separation of duties: requester cannot approve their own adjustment.');
    }

    await this.sequelize.transaction(async (transaction) => {
      adj.status = dto.approve
        ? SeatMatrixAdjustmentStatus.APPROVED
        : SeatMatrixAdjustmentStatus.REJECTED;
      adj.approvedBy = actor.id;
      adj.approvedAt = new Date();
      adj.decisionRemarks = dto.decisionRemarks?.trim() ?? null;
      await adj.save({ transaction });

      if (dto.approve && adj.detail) {
        adj.detail.allocatedSeatCount = adj.newCount;
        await adj.detail.save({ transaction });

        // Recompute totals
        const allDetails = await this.detailModel.findAll({
          where: { seatMatrixId: matrix.id },
          transaction,
        });
        const regTotal = allDetails
          .filter((d) => d.seatType === SeatType.REGULAR)
          .reduce((s, d) => s + d.allocatedSeatCount, 0);
        const addlTotal = allDetails
          .filter((d) => d.seatType === SeatType.ADDITIONAL)
          .reduce((s, d) => s + d.allocatedSeatCount, 0);

        await matrix.update(
          {
            regularSeatTotal: regTotal,
            additionalSeatTotal: addlTotal,
            grandTotal: regTotal + addlTotal,
          },
          { transaction },
        );
      }
    });

    return this.getMatrixDetail(matrixPublicId);
  }

  /**
   * Resolves a matrix blocked in NEEDS_POLICY_CONFIGURATION / NEEDS_REVIEW by letting an
   * authorised admin manually enter integer seat counts, strictly reconciling regular total
   * against approved sanctioned intake while preserving original unrounded decimals.
   */
  async resolveManualSeats(
    matrixPublicId: string,
    dto: ResolveManualSeatsDto,
    actor: AuthenticatedUser,
  ) {
    const matrix = await this.getMatrixDetail(matrixPublicId);
    if (matrix.status === SeatMatrixStatus.PUBLISHED) {
      throw new BadRequestException(
        'Published seat matrices are immutable and cannot be edited manually.',
      );
    }

    const detailMap = new Map((matrix.details ?? []).map((d) => [d.publicId, d]));
    const updatedCounts = new Map<number, number>();
    for (const d of matrix.details ?? []) {
      updatedCounts.set(d.id, d.allocatedSeatCount);
    }

    for (const item of dto.allocations) {
      const detail = detailMap.get(item.detailPublicId);
      if (!detail) {
        throw new BadRequestException(`Seat matrix detail '${item.detailPublicId}' not found.`);
      }
      updatedCounts.set(detail.id, item.allocatedSeatCount);
    }

    const regularSum = (matrix.details ?? [])
      .filter((d) => d.seatType === SeatType.REGULAR)
      .reduce((sum, d) => sum + (updatedCounts.get(d.id) ?? 0), 0);
    const additionalSum = (matrix.details ?? [])
      .filter((d) => d.seatType === SeatType.ADDITIONAL)
      .reduce((sum, d) => sum + (updatedCounts.get(d.id) ?? 0), 0);

    if (regularSum !== matrix.sanctionedIntake) {
      throw new BadRequestException(
        `Regular seats total (${regularSum}) must exactly equal approved sanctioned intake (${matrix.sanctionedIntake}).`,
      );
    }

    const previousStatus = matrix.status;
    await this.sequelize.transaction(async (transaction) => {
      for (const detail of matrix.details ?? []) {
        const nextCount = updatedCounts.get(detail.id) ?? detail.allocatedSeatCount;
        const raw = Number(detail.unroundedValue);
        const adj = nextCount - raw;
        await detail.update(
          {
            allocatedSeatCount: nextCount,
            roundingAdjustment: adj.toFixed(4),
            explanation: `Manual rounding confirmation: raw ${raw.toFixed(4)} → ${nextCount} (${dto.orderReference ? `Ref: ${dto.orderReference}` : dto.reason})`,
          },
          { transaction },
        );
      }

      await matrix.update(
        {
          regularSeatTotal: regularSum,
          additionalSeatTotal: additionalSum,
          grandTotal: regularSum + additionalSum,
          status: SeatMatrixStatus.GENERATED,
          validationIssues: null,
        },
        { transaction },
      );

      await this.historyModel.create(
        {
          seatMatrixId: matrix.id,
          fromStatus: previousStatus,
          toStatus: SeatMatrixStatus.GENERATED,
          actorUserId: actor.id,
          remarks: `Manual seat counts confirmed: ${dto.reason}${dto.orderReference ? ` (Ref: ${dto.orderReference})` : ''}`,
          changedAt: new Date(),
        } as unknown as SeatMatrixStatusHistory,
        { transaction },
      );

      // Refresh parent batch status if all matrices in the batch are now clean
      if (matrix.seatMatrixBatchId) {
        const siblings = await this.matrixModel.findAll({
          where: { seatMatrixBatchId: matrix.seatMatrixBatchId },
          transaction,
        });
        const remainingReview = siblings.filter((s) =>
          [
            SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION,
            SeatMatrixStatus.NEEDS_REVIEW,
          ].includes(s.status),
        ).length;
        const generated = siblings.filter((s) =>
          [SeatMatrixStatus.GENERATED, SeatMatrixStatus.PREVIEW].includes(s.status),
        ).length;
        await this.batchModel.update(
          {
            generatedCount: generated,
            needsReviewCount: remainingReview,
            status:
              remainingReview === 0
                ? SeatMatrixBatchStatus.COMPLETED
                : SeatMatrixBatchStatus.NEEDS_REVIEW,
          },
          { where: { id: matrix.seatMatrixBatchId }, transaction },
        );
      }
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SEAT_MATRIX_MANUAL_SEATS_RESOLVED',
      module: 'seat_matrix',
      resourceType: 'seat_matrix',
      resourcePublicId: matrix.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        sanctionedIntake: matrix.sanctionedIntake,
        regularSeatTotal: regularSum,
        additionalSeatTotal: additionalSum,
        reason: dto.reason,
        orderReference: dto.orderReference ?? null,
      },
    });

    return this.getMatrixDetail(matrixPublicId);
  }

  // =========================================================================
  // COLLEGE / DEPARTMENT PUBLISHED VIEW & ACKNOWLEDGEMENT
  // =========================================================================

  async listPublishedForCollege(actor: AuthenticatedUser) {
    const assignedCollegeIds = await this.collegesService.getAssignedCollegeIdsForUser(actor.id);
    if (assignedCollegeIds.length === 0) return [];

    return this.matrixModel.findAll({
      where: { status: SeatMatrixStatus.PUBLISHED, isCurrent: true },
      include: [
        { model: AdmissionCycle, include: [AdmissionType, AcademicYear] },
        {
          model: CollegeCourseOffering,
          required: true,
          include: [
            {
              model: CollegeCourse,
              required: true,
              where: { collegeId: { [Op.in]: assignedCollegeIds } },
              include: [College, Course],
            },
          ],
        },
        {
          model: SeatMatrixDetail,
          include: [
            { model: ReservationCategory, as: 'category' },
            { model: ReservationCategory, as: 'subcategory' },
          ],
        },
        { model: SeatMatrixAcknowledgement },
      ],
      order: [['publishedAt', 'DESC']],
    });
  }

  async acknowledgePublishedMatrix(
    matrixPublicId: string,
    dto: AcknowledgeSeatMatrixDto,
    actor: AuthenticatedUser,
  ) {
    const matrix = await this.getMatrixDetail(matrixPublicId);
    if (matrix.status !== SeatMatrixStatus.PUBLISHED) {
      throw new BadRequestException('Only PUBLISHED seat matrices can be acknowledged.');
    }

    const collegeId = matrix.offering?.collegeCourse?.collegeId;
    if (collegeId) {
      await this.collegesService.assertCollegeAccess(actor, collegeId);
    }

    return this.ackModel.create({
      seatMatrixId: matrix.id,
      actionType: dto.actionType,
      remarks: dto.remarks?.trim() ?? null,
      actorUserId: actor.id,
    } as unknown as SeatMatrixAcknowledgement);
  }

  // =========================================================================
  // LEVEL 7 READ-ONLY INTEGRATION CONTRACT (PUBLISHED MATRICES ONLY)
  // =========================================================================

  async getLevel7PublishedMatrices(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    const matrices = await this.matrixModel.findAll({
      where: {
        admissionCycleId: cycle.id,
        status: SeatMatrixStatus.PUBLISHED,
        isCurrent: true,
      },
      include: [
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse, include: [College, Course] }],
        },
        { model: ReservationPolicyVersion, include: [ReservationPolicySet] },
        {
          model: SeatMatrixDetail,
          include: [
            { model: ReservationCategory, as: 'category' },
            { model: ReservationCategory, as: 'subcategory' },
          ],
        },
      ],
    });

    const policyIds = [
      ...new Set(matrices.map((m) => m.policyVersionId).filter((id): id is number => id !== null)),
    ];
    const convRules =
      policyIds.length > 0
        ? await this.conversionModel.findAll({
            where: { reservationPolicyVersionId: { [Op.in]: policyIds }, isActive: true },
            include: [
              { model: ReservationCategory, as: 'sourceCategory' },
              { model: ReservationCategory, as: 'targetCategory' },
            ],
            order: [['conversionSequence', 'ASC']],
          })
        : [];

    const convByPolicy = new Map<number, ReservationConversionRule[]>();
    for (const r of convRules) {
      const list = convByPolicy.get(r.reservationPolicyVersionId) ?? [];
      list.push(r);
      convByPolicy.set(r.reservationPolicyVersionId, list);
    }

    return {
      contractVersion: '1.0',
      note: 'Level 7 read-only seat matrix contract. Strictly excludes draft, preview, unapproved, and failed matrices.',
      admissionType: {
        publicId: cycle.admissionType?.publicId,
        code: cycle.admissionType?.code,
        name: cycle.admissionType?.name,
      },
      admissionCycle: {
        publicId: cycle.publicId,
        code: cycle.code,
        name: cycle.name,
      },
      academicYear: {
        publicId: cycle.academicYear?.publicId,
        code: cycle.academicYear?.code,
        name: cycle.academicYear?.name,
      },
      publishedMatricesCount: matrices.length,
      matrices: matrices.map((m) => ({
        matrixPublicId: m.publicId,
        matrixVersion: m.matrixVersion,
        publishedAt: m.publishedAt,
        offeringPublicId: m.offering?.publicId,
        college: m.offering?.collegeCourse?.college
          ? {
              publicId: m.offering.collegeCourse.college.publicId,
              code: m.offering.collegeCourse.college.collegeCode,
              name: m.offering.collegeCourse.college.name,
            }
          : null,
        course: m.offering?.collegeCourse?.course
          ? {
              publicId: m.offering.collegeCourse.course.publicId,
              code: m.offering.collegeCourse.course.programmeCode,
              name: m.offering.collegeCourse.course.programmeName,
            }
          : null,
        sanctionedIntake: m.sanctionedIntake,
        regularSeatTotal: m.regularSeatTotal,
        additionalSeatTotal: m.additionalSeatTotal,
        grandTotal: m.grandTotal,
        policyVersion: m.policyVersion
          ? {
              publicId: m.policyVersion.publicId,
              policyCode: m.policyVersion.policySet?.code,
              versionNumber: m.policyVersion.versionNumber,
            }
          : null,
        details: (m.details ?? []).map((d) => ({
          poolCode: d.poolCode,
          poolName: d.poolName,
          categoryCode: d.category?.code,
          subcategoryCode: d.subcategory?.code ?? null,
          seatType: d.seatType,
          allocatedSeatCount: d.allocatedSeatCount,
        })),
        conversionChain: (m.policyVersionId ? convByPolicy.get(m.policyVersionId) ?? [] : []).map(
          (c) => ({
            sequence: c.conversionSequence,
            sourceCategory: c.sourceCategory?.code,
            targetCategory: c.targetCategory?.code,
            requiresSpecialAllotment: c.requiresSpecialAllotment,
            requiresPublicNotification: c.requiresPublicNotification,
          }),
        ),
      })),
    };
  }
}
