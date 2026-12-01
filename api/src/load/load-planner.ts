import { createHash } from 'crypto';
import type { RawRowStatus } from './entities/csv-raw-row.entity';
import type { CsvRecord } from './csv/csv-reader';
import { validateRow, ValidProductRow } from './csv/row-validator';

export interface PlannedRow {
  lineNumber: number;
  rawLine: string;
  contentHash: string;
  /** Id column as written in the file, for the summary (may be invalid). */
  sourceId: string;
  status: RawRowStatus;
  reasons: string[] | null;
  product: ValidProductRow | null;
}

export const sha256 = (value: string) =>
  createHash('sha256').update(value, 'utf8').digest('hex');

/**
 * Decides, without touching the database, what happens to every CSV line:
 *  - duplicate: identical to an earlier line (e.g. the second "Id 2" line);
 *  - rejected:  fails a per-row rule, or reuses the UpcCode of an earlier valid line
 *               (first occurrence wins, e.g. Id 101 reuses the UPC of Id 9);
 *  - loaded:    valid; becomes a product (unless the UPC is already in the catalog).
 */
export function planLoad(records: CsvRecord[]): PlannedRow[] {
  const firstLineByContent = new Map<string, number>();
  const firstValidByUpc = new Map<string, { line: number; id: string }>();

  return records.map((record) => {
    const base = {
      lineNumber: record.lineNumber,
      rawLine: record.rawLine,
      contentHash: sha256(record.rawLine),
      sourceId: record.fields[0] ?? '',
    };

    const duplicateOf = firstLineByContent.get(record.rawLine);
    if (duplicateOf !== undefined) {
      return {
        ...base,
        status: 'duplicate' as const,
        reasons: [`Exact duplicate of line ${duplicateOf}`],
        product: null,
      };
    }
    firstLineByContent.set(record.rawLine, record.lineNumber);

    const result = validateRow(record.fields);
    if (!result.valid) {
      return {
        ...base,
        status: 'rejected' as const,
        reasons: result.reasons,
        product: null,
      };
    }

    const owner = firstValidByUpc.get(result.row.upcCode);
    if (owner) {
      return {
        ...base,
        status: 'rejected' as const,
        reasons: [
          `UpcCode ${result.row.upcCode} is already used by line ${owner.line} (Id ${owner.id}); UpcCode must be unique`,
        ],
        product: null,
      };
    }
    firstValidByUpc.set(result.row.upcCode, {
      line: record.lineNumber,
      id: base.sourceId,
    });

    return {
      ...base,
      status: 'loaded' as const,
      reasons: null,
      product: result.row,
    };
  });
}
