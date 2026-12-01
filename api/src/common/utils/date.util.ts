/** The only date format the brief accepts and returns: UTC ISO 8601 without milliseconds. */
export const ISO_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
export const ISO_UTC_FORMAT = 'YYYY-MM-DDTHH:mm:ssZ';

/** Formats a date as YYYY-MM-DDTHH:mm:ssZ (milliseconds dropped). */
export function toIsoUtc(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Parses a strict YYYY-MM-DDTHH:mm:ssZ string. Returns null when the format is wrong
 * or the date does not exist (e.g. 2026-02-30T10:00:00Z, which JavaScript would
 * silently roll over to March 2nd).
 */
export function parseIsoUtc(value: string): Date | null {
  if (!ISO_UTC_PATTERN.test(value)) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || toIsoUtc(date) !== value) return null;
  return date;
}
