import { Injectable } from '@nestjs/common';
import { Application } from './models/application.model';
import { ApplicationDocumentStatus } from './models/application-document.model';
import { QualifyingResultStatus } from './models/application-academic-record.model';
import { AddressType } from '../student-profiles/models/student-address.model';

export interface SectionCompleteness {
  sectionCode: string;
  sectionLabel: string;
  completed: boolean;
  blocksSubmission: boolean;
  missingItems: string[];
}

export interface ApplicationCompletenessResult {
  completionPercentage: number;
  readyForSubmission: boolean;
  sections: SectionCompleteness[];
}

@Injectable()
export class ApplicationsCompletenessService {
  evaluate(application: Application): ApplicationCompletenessResult {
    const profile = application.studentProfile;
    const addresses = profile?.addresses || [];
    const academicRecord = application.academicRecord;
    const subjectMarks = academicRecord?.subjectMarks || [];
    const activeDocs = (application.documents || []).filter(
      (d) => d.documentStatus === ApplicationDocumentStatus.UPLOADED,
    );

    const sections: SectionCompleteness[] = [];

    // 1. Personal Details
    const personalMissing: string[] = [];
    if (!profile?.fullName) personalMissing.push('Full name is required');
    if (!profile?.dateOfBirth) personalMissing.push('Date of birth is required');
    if (!profile?.gender) personalMissing.push('Gender is required');
    if (!profile?.nationality) personalMissing.push('Nationality is required');
    sections.push({
      sectionCode: 'personal',
      sectionLabel: 'Personal Details',
      completed: personalMissing.length === 0,
      blocksSubmission: personalMissing.length > 0,
      missingItems: personalMissing,
    });

    // 2. Address & Contact
    const addressMissing: string[] = [];
    const hasComm = addresses.some(
      (a) => a.addressType === AddressType.COMMUNICATION && a.addressLine1 && a.pinCode && a.district,
    );
    if (!hasComm) {
      addressMissing.push('Communication address with PIN code and district is required');
    }
    sections.push({
      sectionCode: 'address',
      sectionLabel: 'Address & Contact',
      completed: addressMissing.length === 0,
      blocksSubmission: addressMissing.length > 0,
      missingItems: addressMissing,
    });

    // 3. Qualifying Examination
    const examMissing: string[] = [];
    if (!academicRecord) {
      examMissing.push('Qualifying examination details must be saved');
    } else {
      if (!academicRecord.registerNumber) examMissing.push('Register / Roll number is required');
      if (!academicRecord.passingYear) examMissing.push('Passing year is required');
    }
    sections.push({
      sectionCode: 'qualifying_exam',
      sectionLabel: 'Qualifying Examination',
      completed: examMissing.length === 0,
      blocksSubmission: examMissing.length > 0,
      missingItems: examMissing,
    });

    // 4. Subject Marks
    const marksMissing: string[] = [];
    if (!academicRecord) {
      marksMissing.push('Select board, scheme, and stream first');
    } else if (academicRecord.resultStatus === QualifyingResultStatus.PASSED) {
      if (subjectMarks.length === 0) {
        marksMissing.push('At least one qualifying subject mark entry is required');
      } else {
        const incomplete = subjectMarks.filter(
          (m) => m.obtainedMarks === null && !m.gradeValue,
        );
        if (incomplete.length > 0) {
          marksMissing.push(
            `${incomplete.length} subject(s) are missing obtained marks or grade`,
          );
        }
      }
    }
    sections.push({
      sectionCode: 'subject_marks',
      sectionLabel: 'Subjects & Marks',
      completed: marksMissing.length === 0,
      blocksSubmission: marksMissing.length > 0,
      missingItems: marksMissing,
    });

    // 5. Claims (optional unless declared)
    sections.push({
      sectionCode: 'claims',
      sectionLabel: 'Reservation & Weightage Claims',
      completed: true,
      blocksSubmission: false,
      missingItems: [],
    });

    // 6. Documents (Student Passport Photo and Student Signature required)
    const docMissing: string[] = [];
    const uploadedCodes = new Set(activeDocs.map((d) => d.documentCode));
    if (!uploadedCodes.has('PHOTO')) {
      docMissing.push('Student Passport Photograph (PHOTO) is required');
    }
    if (!uploadedCodes.has('SIGNATURE')) {
      docMissing.push('Student Signature (SIGNATURE) is required');
    }
    sections.push({
      sectionCode: 'documents',
      sectionLabel: 'Supporting Documents',
      completed: docMissing.length === 0,
      blocksSubmission: docMissing.length > 0,
      missingItems: docMissing,
    });

    const completedCount = sections.filter((s) => s.completed).length;
    const completionPercentage = Math.round(
      (completedCount / sections.length) * 100,
    );
    const readyForSubmission = sections.every((s) => !s.blocksSubmission);

    return {
      completionPercentage,
      readyForSubmission,
      sections,
    };
  }
}
