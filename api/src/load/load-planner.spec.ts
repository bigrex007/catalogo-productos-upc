import { readFileSync } from 'fs';
import { join } from 'path';
import { CsvRecord, readCsv } from './csv/csv-reader';
import { planLoad, sha256 } from './load-planner';

const line = (id: string, upc: string, description = 'Product') =>
  `${id},${description},${upc},LAC,LAC-LEC,2026-01-19T13:52:50Z,2026-01-31T14:36:50Z,a,b`;

const records = (...lines: string[]): CsvRecord[] =>
  lines.map((rawLine, index) => ({
    lineNumber: index + 2,
    rawLine,
    fields: rawLine.split(','),
  }));

describe('planLoad', () => {
  it('loads valid rows and hashes each raw line', () => {
    const [row] = planLoad(records(line('1', '778100434956')));
    expect(row).toMatchObject({
      lineNumber: 2,
      status: 'loaded',
      reasons: null,
      contentHash: sha256(line('1', '778100434956')),
    });
    expect(row.product?.upcCode).toBe('778100434956');
  });

  it('marks an identical line as duplicate of the first one (second Id 2)', () => {
    const plan = planLoad(
      records(line('2', '778100434956'), line('2', '778100434956')),
    );
    expect(plan.map((row) => row.status)).toEqual(['loaded', 'duplicate']);
    expect(plan[1].reasons).toEqual(['Exact duplicate of line 2']);
    expect(plan[1].product).toBeNull();
  });

  it('rejects a different row that reuses an earlier UPC, first one wins (Id 101 vs Id 9)', () => {
    const plan = planLoad(
      records(
        line('9', '731135748917', 'Jugo de Naranja 1L Pack 6'),
        line('101', '731135748917', 'Jugo de Naranja Natural 1L'),
      ),
    );
    expect(plan.map((row) => row.status)).toEqual(['loaded', 'rejected']);
    expect(plan[1].reasons).toEqual([
      'UpcCode 731135748917 is already used by line 2 (Id 9); UpcCode must be unique',
    ]);
  });

  it('does not let an invalid row claim a UPC', () => {
    const plan = planLoad(
      records(
        line('1', '778100434956').replace('LAC,LAC-LEC', 'LAC,'),
        line('2', '778100434956'),
      ),
    );
    expect(plan.map((row) => row.status)).toEqual(['rejected', 'loaded']);
  });

  it('accepts a repeated source Id with a different UPC (second Id 50)', () => {
    const plan = planLoad(
      records(line('50', '779694383828'), line('50', '641395376723')),
    );
    expect(plan.map((row) => row.status)).toEqual(['loaded', 'loaded']);
  });

  it('classifies productos.csv as 106 loaded, 1 duplicate and 13 rejected', () => {
    const file = readCsv(
      readFileSync(join(__dirname, '../../../data/productos.csv'), 'utf8'),
    );
    const plan = planLoad(file.records);
    const count = (status: string) =>
      plan.filter((row) => row.status === status).length;

    expect(plan).toHaveLength(120);
    expect(count('loaded')).toBe(106);
    expect(count('duplicate')).toBe(1);
    expect(count('rejected')).toBe(13);

    const loaded = plan.filter((row) => row.product);
    expect(new Set(loaded.map((row) => row.product?.categoryCode)).size).toBe(
      5,
    );
    expect(
      new Set(loaded.map((row) => row.product?.subCategoryCode)).size,
    ).toBe(17);
  });
});
