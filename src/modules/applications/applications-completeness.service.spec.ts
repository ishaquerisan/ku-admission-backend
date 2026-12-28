import { ApplicationsCompletenessService } from './applications-completeness.service';
import { Application } from './models/application.model';
import { QualifyingResultStatus } from './models/application-academic-record.model';
import { ApplicationDocumentStatus } from './models/application-document.model';
import { AddressType } from '../student-profiles/models/student-address.model';

describe('ApplicationsCompletenessService', () => {
  const service = new ApplicationsCompletenessService();

  it('blocks submission when required sections or documents are missing', () => {
    const incompleteApp = {
      studentProfile: {
        fullName: 'Ananya',
        dateOfBirth: null,
        gender: null,
        nationality: 'Indian',
        addresses: [],
      },
      academicRecord: null,
      claims: [],
      documents: [],
    } as unknown as Application;

    const result = service.evaluate(incompleteApp);
    expect(result.readyForSubmission).toBe(false);
    expect(result.completionPercentage).toBeLessThan(100);
  });

  it('marks application readyForSubmission when all mandatory sections and docs are present', () => {
    const completeApp = {
      studentProfile: {
        fullName: 'Ananya Krishnan',
        dateOfBirth: '2008-05-10',
        gender: 'FEMALE',
        nationality: 'Indian',
        addresses: [
          {
            addressType: AddressType.COMMUNICATION,
            addressLine1: '12 College Road',
            pinCode: '670001',
            district: 'Kannur',
          },
        ],
      },
      academicRecord: {
        registerNumber: 'REG2026001',
        passingYear: 2026,
        resultStatus: QualifyingResultStatus.PASSED,
        subjectMarks: [{ obtainedMarks: '190.00', gradeValue: null }],
      },
      claims: [],
      documents: [
        {
          documentCode: 'PHOTO',
          documentStatus: ApplicationDocumentStatus.UPLOADED,
        },
        {
          documentCode: 'SIGNATURE',
          documentStatus: ApplicationDocumentStatus.UPLOADED,
        },
      ],
    } as unknown as Application;

    const result = service.evaluate(completeApp);
    expect(result.readyForSubmission).toBe(true);
    expect(result.completionPercentage).toBe(100);
  });
});
