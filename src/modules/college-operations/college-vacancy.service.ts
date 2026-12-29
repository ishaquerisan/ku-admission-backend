import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, Transaction } from 'sequelize';
import { SeatMatrix } from '../reservation-seat-matrix/models/seat-matrix.model';
import { SeatMatrixDetail } from '../reservation-seat-matrix/models/seat-matrix-detail.model';
import { SeatMatrixStatus } from '../reservation-seat-matrix/models/reservation-seat-matrix.enums';
import { ReservationCategory } from '../applications/models/reservation-category.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { Course } from '../courses/models/course.model';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { StudentAllotmentStatus } from '../allotment/models/allotment.enums';
import { AdmissionConfirmation } from '../admission-confirmation/models/admission-confirmation.model';
import {
  AllotmentResponseStatus,
  JoiningStatus,
} from '../admission-confirmation/models/admission-confirmation.enums';
import { SpotAdmissionAllocation } from './models/spot-admission-allocation.model';
import { SpotAllocationStatus } from './models/college-operations.enums';

export interface PoolVacancySummary {
  poolCode: string;
  poolName: string;
  categoryCode: string;
  seatType: string;
  approvedSeats: number;
  centralAllottedOccupied: number;
  spotAllocatedOccupied: number;
  temporaryJoinedCount: number;
  permanentJoinedCount: number;
  releasedOrCancelledCount: number;
  totalOccupied: number;
  vacancy: number;
}

export interface OfferingVacancySummary {
  seatMatrixId: number;
  seatMatrixPublicId: string;
  matrixVersion: number;
  matrixStatus: string;
  courseOfferingId: number;
  courseOfferingPublicId: string;
  coursePublicId: string | null;
  programmeCode: string;
  programmeName: string;
  sanctionedIntake: number;
  regularSeatTotal: number;
  additionalSeatTotal: number;
  grandTotal: number;
  totalOccupied: number;
  totalVacancy: number;
  temporaryJoinedTotal: number;
  permanentJoinedTotal: number;
  spotAllocatedTotal: number;
  snapshotTimestamp: string;
  pools: PoolVacancySummary[];
}

/**
 * Single authoritative vacancy calculation service used by:
 * - College Dashboard
 * - College Seat Matrix & Vacancies
 * - College Quota-based Admissions
 * - Spot Admission atomic allocation (supports transaction + row-level lock)
 */
@Injectable()
export class CollegeVacancyService {
  constructor(
    @InjectModel(SeatMatrix)
    private readonly seatMatrixModel: typeof SeatMatrix,
    @InjectModel(SeatMatrixDetail)
    private readonly seatMatrixDetailModel: typeof SeatMatrixDetail,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(StudentAllotment)
    private readonly studentAllotmentModel: typeof StudentAllotment,
    @InjectModel(AdmissionConfirmation)
    private readonly confirmationModel: typeof AdmissionConfirmation,
    @InjectModel(SpotAdmissionAllocation)
    private readonly spotAllocationModel: typeof SpotAdmissionAllocation,
  ) {}

  /**
   * Computes live pool-level vacancies for a college's offerings in an admission cycle.
   * Pending payments NEVER release seats; only official DECLINED / CANCELLED / NOT_JOINED
   * transitions release a central allotment seat.
   */
  async computeCollegeVacancies(params: {
    collegeId: number;
    admissionCycleId: number;
    courseOfferingId?: number;
    transaction?: Transaction;
    lockMatrix?: boolean;
  }): Promise<OfferingVacancySummary[]> {
    const offeringWhere: Record<string, unknown> = {};
    if (params.courseOfferingId) {
      offeringWhere.id = params.courseOfferingId;
    }

    const offerings = await this.offeringModel.findAll({
      where: offeringWhere,
      include: [
        {
          model: CollegeCourse,
          where: { collegeId: params.collegeId },
          required: true,
          include: [Course],
        },
      ],
      transaction: params.transaction,
    });
    if (offerings.length === 0) {
      return [];
    }

    const offeringIds = offerings.map((o) => o.id);
    const offeringById = new Map(offerings.map((o) => [o.id, o]));

    const matrices = await this.seatMatrixModel.findAll({
      where: {
        admissionCycleId: params.admissionCycleId,
        courseOfferingId: { [Op.in]: offeringIds },
        isCurrent: true,
        status: { [Op.in]: [SeatMatrixStatus.PUBLISHED, SeatMatrixStatus.APPROVED] },
      },
      transaction: params.transaction,
      lock: params.lockMatrix && params.transaction ? params.transaction.LOCK.UPDATE : undefined,
    });
    if (matrices.length === 0) {
      return [];
    }

    const matrixIds = matrices.map((m) => m.id);
    const details = await this.seatMatrixDetailModel.findAll({
      where: { seatMatrixId: { [Op.in]: matrixIds } },
      include: [
        { model: ReservationCategory, as: 'category' },
        { model: ReservationCategory, as: 'subcategory' },
      ],
      order: [['allocationSequence', 'ASC']],
      transaction: params.transaction,
    });

    const allotments = await this.studentAllotmentModel.findAll({
      where: {
        admissionCycleId: params.admissionCycleId,
        courseOfferingId: { [Op.in]: offeringIds },
        isCurrent: true,
      },
      transaction: params.transaction,
    });

    const allotmentIds = allotments.map((a) => a.id);
    const confirmations =
      allotmentIds.length > 0
        ? await this.confirmationModel.findAll({
            where: { studentAllotmentId: { [Op.in]: allotmentIds } },
            transaction: params.transaction,
          })
        : [];
    const confirmationByAllotmentId = new Map(
      confirmations.map((c) => [c.studentAllotmentId, c]),
    );

    const spotAllocations = await this.spotAllocationModel.findAll({
      where: {
        collegeId: params.collegeId,
        admissionCycleId: params.admissionCycleId,
        courseOfferingId: { [Op.in]: offeringIds },
        status: { [Op.in]: [SpotAllocationStatus.ALLOCATED, SpotAllocationStatus.CONFIRMED] },
      },
      transaction: params.transaction,
    });

    const snapshotTimestamp = new Date().toISOString();
    const results: OfferingVacancySummary[] = [];

    for (const matrix of matrices) {
      const offering = offeringById.get(matrix.courseOfferingId);
      const matrixDetails = details.filter((d) => d.seatMatrixId === matrix.id);
      const offeringAllotments = allotments.filter(
        (a) => a.courseOfferingId === matrix.courseOfferingId,
      );
      const offeringSpotAllocs = spotAllocations.filter(
        (s) => s.courseOfferingId === matrix.courseOfferingId,
      );

      const pools: PoolVacancySummary[] = matrixDetails.map((d) => {
        const categoryCode = d.subcategory?.code || d.category?.code || d.poolCode;
        const poolAllotments = offeringAllotments.filter(
          (a) =>
            a.poolCode === d.poolCode &&
            (a.categoryCode === categoryCode || a.categoryCode === d.poolCode) &&
            a.seatType === d.seatType,
        );

        let centralOccupied = 0;
        let releasedOrCancelled = 0;
        let tempJoined = 0;
        let permJoined = 0;

        for (const allot of poolAllotments) {
          const conf = confirmationByAllotmentId.get(allot.id);
          const isReleased =
            allot.status === StudentAllotmentStatus.CANCELLED ||
            allot.status === StudentAllotmentStatus.WITHDRAWN ||
            allot.status === StudentAllotmentStatus.UPGRADED_OUT ||
            conf?.responseStatus === AllotmentResponseStatus.DECLINED ||
            conf?.joiningStatus === JoiningStatus.JOINING_CANCELLED;

          if (isReleased) {
            releasedOrCancelled += 1;
          } else {
            centralOccupied += 1;
            if (conf?.joiningStatus === JoiningStatus.TEMPORARILY_JOINED) {
              tempJoined += 1;
            } else if (conf?.joiningStatus === JoiningStatus.PERMANENTLY_JOINED) {
              permJoined += 1;
            }
          }
        }

        const spotOccupied = offeringSpotAllocs.filter(
          (s) =>
            s.poolCode === d.poolCode &&
            (s.categoryCode === categoryCode || s.categoryCode === d.poolCode) &&
            s.seatType === d.seatType,
        ).length;

        const totalOccupied = centralOccupied + spotOccupied;
        const vacancy = Math.max(0, d.allocatedSeatCount - totalOccupied);

        return {
          poolCode: d.poolCode,
          poolName: d.poolName,
          categoryCode,
          seatType: d.seatType,
          approvedSeats: d.allocatedSeatCount,
          centralAllottedOccupied: centralOccupied,
          spotAllocatedOccupied: spotOccupied,
          temporaryJoinedCount: tempJoined,
          permanentJoinedCount: permJoined,
          releasedOrCancelledCount: releasedOrCancelled,
          totalOccupied,
          vacancy,
        };
      });

      const totalOccupied = pools.reduce((acc, p) => acc + p.totalOccupied, 0);
      const totalVacancy = pools.reduce((acc, p) => acc + p.vacancy, 0);
      const temporaryJoinedTotal = pools.reduce((acc, p) => acc + p.temporaryJoinedCount, 0);
      const permanentJoinedTotal = pools.reduce((acc, p) => acc + p.permanentJoinedCount, 0);
      const spotAllocatedTotal = pools.reduce((acc, p) => acc + p.spotAllocatedOccupied, 0);

      results.push({
        seatMatrixId: matrix.id,
        seatMatrixPublicId: matrix.publicId,
        matrixVersion: matrix.matrixVersion,
        matrixStatus: matrix.status,
        courseOfferingId: matrix.courseOfferingId,
        courseOfferingPublicId: offering?.publicId || '',
        coursePublicId: offering?.collegeCourse?.course?.publicId || null,
        programmeCode: offering?.collegeCourse?.course?.programmeCode || 'UNKNOWN',
        programmeName: offering?.collegeCourse?.course?.programmeName || 'Unknown Programme',
        sanctionedIntake: matrix.sanctionedIntake,
        regularSeatTotal: matrix.regularSeatTotal,
        additionalSeatTotal: matrix.additionalSeatTotal,
        grandTotal: matrix.grandTotal,
        totalOccupied,
        totalVacancy,
        temporaryJoinedTotal,
        permanentJoinedTotal,
        spotAllocatedTotal,
        snapshotTimestamp,
        pools,
      });
    }

    return results;
  }
}
