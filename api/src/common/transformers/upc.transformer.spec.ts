import { upcTransformer } from './upc.transformer';

/** UPC storage (HU-01 note: numeric column) without losing leading zeros. */
describe('upcTransformer', () => {
  const fromDb = (value: string | null) =>
    upcTransformer.from(value) as string | null;

  it('pads values read from BIGINT back to 12 digits', () => {
    // PostgreSQL returns BIGINT as text without leading zeros: 010433218194 -> "10433218194".
    expect(fromDb('10433218194')).toBe('010433218194');
    expect(fromDb('5')).toBe('000000000005');
  });

  it('keeps 12-digit values unchanged', () => {
    expect(fromDb('778100434956')).toBe('778100434956');
  });

  it('passes null through', () => {
    expect(fromDb(null)).toBeNull();
  });

  it('writes the 12-digit string as is (PostgreSQL casts it to BIGINT)', () => {
    expect(upcTransformer.to('010433218194')).toBe('010433218194');
  });
});
