import { ISO_UTC_FORMAT, parseIsoUtc } from '../../common/utils/date.util';

export const CSV_COLUMNS = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

const UPC_PATTERN = /^\d{12}$/;
const CATEGORY_PATTERN = /^[A-Z]+$/;
const SUBCATEGORY_PATTERN = /^[A-Z]+-[A-Z]+$/;
const MAX_DESCRIPTION_LENGTH = 255;
const MAX_USER_LENGTH = 100;

export interface ValidProductRow {
  sourceId: number;
  upcDescription: string;
  /** Exactly 12 digits, leading zeros kept. */
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export type RowValidationResult =
  { valid: true; row: ValidProductRow } | { valid: false; reasons: string[] };

/** Throws if the header is not exactly the expected columns, in order. */
export function assertCsvHeader(header: string[]): void {
  const expected = CSV_COLUMNS.join(',');
  if (header.join(',') !== expected) {
    throw new Error(
      `Unexpected CSV header. Expected "${expected}", got "${header.join(',')}"`,
    );
  }
}

/**
 * Strict validation of one CSV row (decision: strict reject).
 * Nothing is trimmed, uppercased or guessed: any deviation from the brief's format
 * rejects the row with every reason found, so support can fix the source file.
 * Rules that need other rows (duplicates, UPC already used) are checked by the load service.
 */
export function validateRow(fields: string[]): RowValidationResult {
  if (fields.length !== CSV_COLUMNS.length) {
    return {
      valid: false,
      reasons: [
        `Expected ${CSV_COLUMNS.length} columns, found ${fields.length} (unquoted comma in a value?)`,
      ],
    };
  }

  const [
    id,
    upcDescription,
    upcCode,
    categoryCode,
    subCategoryCode,
    dateAdded,
    updatedDate,
    addedBy,
    modifiedBy,
  ] = fields;
  const reasons: string[] = [];

  CSV_COLUMNS.forEach((column, index) => {
    if (fields[index] !== fields[index].trim()) {
      reasons.push(`${column} has leading or trailing spaces`);
    }
  });

  if (!/^\d+$/.test(id)) {
    reasons.push(`Id must be a positive integer, got ${JSON.stringify(id)}`);
  }

  if (upcDescription.length > MAX_DESCRIPTION_LENGTH) {
    reasons.push(
      `UpcDescription must be at most ${MAX_DESCRIPTION_LENGTH} characters`,
    );
  }

  if (upcCode === '') {
    reasons.push('UpcCode is required');
  } else if (!UPC_PATTERN.test(upcCode)) {
    reasons.push(
      `UpcCode must be exactly 12 digits, got ${JSON.stringify(upcCode)}`,
    );
  }

  if (categoryCode === '') {
    reasons.push('CategoryCode is required');
  } else if (!CATEGORY_PATTERN.test(categoryCode)) {
    reasons.push(
      `CategoryCode must be uppercase letters, got ${JSON.stringify(categoryCode)}`,
    );
  }

  if (subCategoryCode === '') {
    reasons.push('SubCategoryCode is required');
  } else if (!SUBCATEGORY_PATTERN.test(subCategoryCode)) {
    reasons.push(
      `SubCategoryCode must look like CAT-SUB in uppercase, got ${JSON.stringify(subCategoryCode)}`,
    );
  } else if (
    CATEGORY_PATTERN.test(categoryCode) &&
    !subCategoryCode.startsWith(`${categoryCode}-`)
  ) {
    // ASSUMPTION A1 (documented in ia/planes/01-implementation-plan.md, "Assumptions"):
    // the CSV has no subcategory master, so a subcategory belongs to the category its
    // code starts with (LAC-LEC -> LAC). All 100 clean rows follow this convention.
    // If the business ever uses codes that break it, this is the only check to change.
    // After the load, the API checks membership against the subcategories table instead.
    reasons.push(
      `SubCategoryCode ${subCategoryCode} does not belong to CategoryCode ${categoryCode}`,
    );
  }

  const added = validateDate('DateAdded', dateAdded, reasons);
  const updated = validateDate('UpdatedDate', updatedDate, reasons);
  if (added && updated && updated < added) {
    reasons.push(
      `UpdatedDate (${updatedDate}) is earlier than DateAdded (${dateAdded})`,
    );
  }

  validateUser('AddedBy', addedBy, reasons);
  validateUser('ModifiedBy', modifiedBy, reasons);

  if (reasons.length > 0 || !added || !updated) {
    return { valid: false, reasons };
  }

  return {
    valid: true,
    row: {
      sourceId: Number(id),
      upcDescription,
      upcCode,
      categoryCode,
      subCategoryCode,
      dateAdded: added,
      updatedDate: updated,
      addedBy,
      modifiedBy,
    },
  };
}

function validateDate(
  column: string,
  value: string,
  reasons: string[],
): Date | null {
  if (value === '') {
    reasons.push(`${column} is required`);
    return null;
  }
  const date = parseIsoUtc(value);
  if (!date) {
    reasons.push(
      `${column} must be a valid UTC date in ${ISO_UTC_FORMAT} format, got ${JSON.stringify(value)}`,
    );
  }
  return date;
}

function validateUser(column: string, value: string, reasons: string[]): void {
  if (value === '') {
    reasons.push(`${column} is required`);
  } else if (value.length > MAX_USER_LENGTH) {
    reasons.push(`${column} must be at most ${MAX_USER_LENGTH} characters`);
  }
}
