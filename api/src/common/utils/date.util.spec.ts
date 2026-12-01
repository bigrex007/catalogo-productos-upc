import { parseIsoUtc, toIsoUtc } from './date.util';

describe('date.util', () => {
  it('parses a strict UTC ISO 8601 date', () => {
    expect(parseIsoUtc('2026-01-15T14:30:00Z')?.toISOString()).toBe(
      '2026-01-15T14:30:00.000Z',
    );
  });

  it.each([
    ['impossible calendar date', '2026-02-30T10:00:00Z'],
    ['day/month format', '15/03/2026 10:00'],
    ['missing Z (not UTC)', '2026-01-15T14:30:00'],
    ['milliseconds', '2026-01-15T14:30:00.000Z'],
    ['offset instead of Z', '2026-01-15T14:30:00+00:00'],
    ['empty string', ''],
  ])('rejects %s', (_label, value) => {
    expect(parseIsoUtc(value)).toBeNull();
  });

  it('formats without milliseconds', () => {
    expect(toIsoUtc(new Date('2026-01-15T14:30:00.123Z'))).toBe(
      '2026-01-15T14:30:00Z',
    );
  });
});
