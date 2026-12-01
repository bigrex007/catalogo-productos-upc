import { parse } from 'csv-parse/sync';

export interface CsvRecord {
  /** 1-based line number in the file; the header is line 1. */
  lineNumber: number;
  /** The line exactly as it appears in the file, without the line break. */
  rawLine: string;
  fields: string[];
}

interface ParsedRow {
  record: string[];
  raw: string;
  info: { lines: number };
}

export interface CsvFile {
  header: string[];
  records: CsvRecord[];
}

/**
 * Parses CSV text (RFC 4180: quoted fields, "" escapes, commas inside quotes).
 * Values are NOT trimmed and rows with a wrong column count are kept, so the
 * validator can reject them with a reason instead of the parser hiding them.
 */
export function readCsv(content: string): CsvFile {
  // With raw + info enabled, csv-parse returns objects instead of string arrays,
  // but its typings don't reflect the options, hence the cast through unknown.
  const rows = parse(content, {
    bom: true,
    relax_column_count: true,
    skip_empty_lines: true,
    raw: true,
    info: true,
  }) as unknown as ParsedRow[];

  if (rows.length === 0) {
    throw new Error('The CSV file is empty');
  }

  const [headerRow, ...dataRows] = rows;
  return {
    header: headerRow.record,
    records: dataRows.map(({ record, raw, info }) => ({
      lineNumber: info.lines,
      rawLine: raw.replace(/(\r\n|\r|\n)$/, ''),
      fields: record,
    })),
  };
}
