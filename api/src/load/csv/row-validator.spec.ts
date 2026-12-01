import { readFileSync } from 'fs';
import { join } from 'path';
import { readCsv } from './csv-reader';
import { assertCsvHeader, CSV_COLUMNS, validateRow } from './row-validator';

/** A valid row; each test overrides only the column under test. */
const validFields = (overrides: Partial<Record<string, string>> = {}) => {
  const base: Record<string, string> = {
    Id: '2',
    UpcDescription: 'Leche Entera 1L',
    UpcCode: '778100434956',
    CategoryCode: 'LAC',
    SubCategoryCode: 'LAC-LEC',
    DateAdded: '2026-01-19T13:52:50Z',
    UpdatedDate: '2026-01-31T14:36:50Z',
    AddedBy: 'mrivera',
    ModifiedBy: 'kmartinez',
  };
  return CSV_COLUMNS.map((column) => overrides[column] ?? base[column]);
};

const reasonsFor = (overrides: Partial<Record<string, string>>) => {
  const result = validateRow(validFields(overrides));
  return result.valid ? [] : result.reasons;
};

describe('validateRow', () => {
  it('accepts a valid row and converts its values', () => {
    expect(validateRow(validFields())).toEqual({
      valid: true,
      row: {
        sourceId: 2,
        upcDescription: 'Leche Entera 1L',
        upcCode: '778100434956',
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
        dateAdded: new Date('2026-01-19T13:52:50Z'),
        updatedDate: new Date('2026-01-31T14:36:50Z'),
        addedBy: 'mrivera',
        modifiedBy: 'kmartinez',
      },
    });
  });

  it('keeps the leading zero of the UPC (row 102)', () => {
    const result = validateRow(validFields({ UpcCode: '010433218194' }));
    expect(result.valid && result.row.upcCode).toBe('010433218194');
  });

  it('accepts an empty description: it is not a required field (row 111)', () => {
    expect(validateRow(validFields({ UpcDescription: '' })).valid).toBe(true);
  });

  describe('rejects the dirty rows of productos.csv', () => {
    it.each([
      [
        '103: 11 digits',
        { UpcCode: '10433218194' },
        'UpcCode must be exactly 12 digits',
      ],
      [
        '104: scientific notation',
        { UpcCode: '4.24E+11' },
        'UpcCode must be exactly 12 digits',
      ],
      [
        '105: letter O instead of zero',
        { UpcCode: '32871O122691' },
        'UpcCode must be exactly 12 digits',
      ],
      [
        '107: spaces around the UPC',
        { UpcCode: ' 863794026546 ' },
        'UpcCode has leading or trailing spaces',
      ],
      [
        '108: lowercase category',
        { CategoryCode: 'lac', SubCategoryCode: 'lac-yog' },
        'CategoryCode must be uppercase letters',
      ],
      [
        '112: subcategory of another category',
        { CategoryCode: 'BEB', SubCategoryCode: 'LAC-LEC' },
        'SubCategoryCode LAC-LEC does not belong to CategoryCode BEB',
      ],
      ['113: empty category', { CategoryCode: '' }, 'CategoryCode is required'],
      [
        '114: empty subcategory',
        { SubCategoryCode: '' },
        'SubCategoryCode is required',
      ],
      [
        '115: impossible date',
        { DateAdded: '2026-02-30T10:00:00Z' },
        'DateAdded must be a valid UTC date',
      ],
      [
        '116: day/month date',
        { DateAdded: '15/03/2026 10:00' },
        'DateAdded must be a valid UTC date',
      ],
      [
        '117: updated before added',
        {
          DateAdded: '2026-06-20T10:00:00Z',
          UpdatedDate: '2026-01-05T09:00:00Z',
        },
        'UpdatedDate (2026-01-05T09:00:00Z) is earlier than DateAdded',
      ],
      ['empty UPC', { UpcCode: '' }, 'UpcCode is required'],
      ['non-numeric Id', { Id: 'abc' }, 'Id must be a positive integer'],
      ['empty AddedBy', { AddedBy: '' }, 'AddedBy is required'],
    ])('row %s', (_label, overrides, expectedReason) => {
      const reasons = reasonsFor(overrides);
      expect(reasons.some((reason) => reason.startsWith(expectedReason))).toBe(
        true,
      );
    });

    it('118: wrong column count', () => {
      expect(validateRow([...validFields(), 'extra'])).toEqual({
        valid: false,
        reasons: ['Expected 9 columns, found 10 (unquoted comma in a value?)'],
      });
    });
  });

  it('reports every problem of a row at once', () => {
    expect(reasonsFor({ UpcCode: '', CategoryCode: '', AddedBy: '' })).toEqual([
      'UpcCode is required',
      'CategoryCode is required',
      'AddedBy is required',
    ]);
  });
});

describe('assertCsvHeader', () => {
  it('accepts the expected header', () => {
    expect(() => assertCsvHeader([...CSV_COLUMNS])).not.toThrow();
  });

  it('rejects a different header', () => {
    expect(() => assertCsvHeader(['Id', 'Name'])).toThrow(
      'Unexpected CSV header',
    );
  });
});

describe('productos.csv', () => {
  it('has 120 rows, of which exactly the 12 known dirty rows fail on their own', () => {
    const file = readCsv(
      readFileSync(join(__dirname, '../../../../data/productos.csv'), 'utf8'),
    );
    assertCsvHeader(file.header);

    const invalidIds = file.records
      .filter((record) => !validateRow(record.fields).valid)
      .map((record) => record.fields[0]);

    expect(file.records).toHaveLength(120);
    expect(invalidIds).toEqual([
      '103',
      '104',
      '105',
      '107',
      '108',
      '112',
      '113',
      '114',
      '115',
      '116',
      '117',
      '118',
    ]);
  });
});
