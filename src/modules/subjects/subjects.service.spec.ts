import { BadRequestException } from '@nestjs/common';
import { SubjectsService } from './subjects.service';
import { LanguageType } from './models/academic-subject.model';

describe('SubjectsService (language classification rules)', () => {
  const service = new SubjectsService({} as never, { log: jest.fn() } as never);

  it('rejects non-null languageType when isLanguage is false', () => {
    expect(() =>
      service.validateLanguageClassification(false, LanguageType.ENGLISH),
    ).toThrow(BadRequestException);
  });

  it('rejects missing languageType when isLanguage is true', () => {
    expect(() => service.validateLanguageClassification(true, null)).toThrow(
      BadRequestException,
    );
  });

  it('accepts isLanguage=false with null languageType', () => {
    expect(() =>
      service.validateLanguageClassification(false, null),
    ).not.toThrow();
  });

  it('accepts isLanguage=true with valid languageType', () => {
    expect(() =>
      service.validateLanguageClassification(true, LanguageType.FIRST_LANGUAGE),
    ).not.toThrow();
  });
});
