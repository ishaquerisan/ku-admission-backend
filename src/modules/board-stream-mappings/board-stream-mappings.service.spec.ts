import { BadRequestException } from '@nestjs/common';
import { BoardStreamMappingsService } from './board-stream-mappings.service';
import { MarksStructureType } from './models/board-stream-subject.model';

describe('BoardStreamMappingsService (marks reconciliation)', () => {
  const service = new BoardStreamMappingsService(
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    { log: jest.fn() } as never,
  );

  it('rejects zero or negative totalMaxMarks', () => {
    expect(() =>
      service.validateMarksStructure(
        MarksStructureType.TOTAL_ONLY,
        0,
        null,
        null,
        null,
        null,
      ),
    ).toThrow(BadRequestException);
  });

  it('rejects THEORY_PRACTICAL when component sum does not equal totalMaxMarks', () => {
    expect(() =>
      service.validateMarksStructure(
        MarksStructureType.THEORY_PRACTICAL,
        200,
        120,
        60,
        null,
        null,
      ),
    ).toThrow(BadRequestException);
  });

  it('accepts THEORY_PRACTICAL_INTERNAL when theory + practical + internal equals total', () => {
    expect(() =>
      service.validateMarksStructure(
        MarksStructureType.THEORY_PRACTICAL_INTERNAL,
        200,
        120,
        40,
        40,
        null,
      ),
    ).not.toThrow();
  });
});
