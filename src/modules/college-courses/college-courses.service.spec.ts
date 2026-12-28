import { BadRequestException } from '@nestjs/common';
import { CollegeCoursesService } from './college-courses.service';
import {
  Affiliation,
  AffiliationVerificationStatus,
} from '../affiliations/models/affiliation.model';

describe('CollegeCoursesService (affiliation validation)', () => {
  const service = new CollegeCoursesService(
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );

  it('rejects activation when affiliation is missing', () => {
    expect(() => service.assertValidAffiliationForActivation(null)).toThrow(
      BadRequestException,
    );
  });

  it('rejects activation when affiliation is not VERIFIED', () => {
    const pendingAff = {
      referenceNumber: 'AFF-1',
      verificationStatus: AffiliationVerificationStatus.PENDING,
      validTo: '2099-12-31',
    } as Affiliation;
    expect(() => service.assertValidAffiliationForActivation(pendingAff)).toThrow(
      BadRequestException,
    );
  });

  it('rejects activation when affiliation is expired', () => {
    const expiredAff = {
      referenceNumber: 'AFF-OLD',
      verificationStatus: AffiliationVerificationStatus.VERIFIED,
      validTo: '2020-01-01',
    } as Affiliation;
    expect(() => service.assertValidAffiliationForActivation(expiredAff)).toThrow(
      BadRequestException,
    );
  });

  it('accepts verified, non-expired affiliation', () => {
    const validAff = {
      referenceNumber: 'AFF-OK',
      verificationStatus: AffiliationVerificationStatus.VERIFIED,
      validTo: '2099-12-31',
    } as Affiliation;
    expect(() =>
      service.assertValidAffiliationForActivation(validAff),
    ).not.toThrow();
  });
});
