import { readCsv } from './csv-reader';

describe('readCsv', () => {
  const header =
    'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy';

  it('returns the header and each record with its line number and raw line', () => {
    const file = readCsv(
      `${header}\n1,Leche Entera 1L,778100434956,LAC,LAC-LEC,2026-01-19T13:52:50Z,2026-01-31T14:36:50Z,mrivera,kmartinez\n`,
    );
    expect(file.header).toHaveLength(9);
    expect(file.records).toEqual([
      {
        lineNumber: 2,
        rawLine:
          '1,Leche Entera 1L,778100434956,LAC,LAC-LEC,2026-01-19T13:52:50Z,2026-01-31T14:36:50Z,mrivera,kmartinez',
        fields: [
          '1',
          'Leche Entera 1L',
          '778100434956',
          'LAC',
          'LAC-LEC',
          '2026-01-19T13:52:50Z',
          '2026-01-31T14:36:50Z',
          'mrivera',
          'kmartinez',
        ],
      },
    ]);
  });

  it('handles quoted commas and escaped quotes (rows 109 and 110)', () => {
    const file = readCsv(
      `${header}\n109,"Galletas de Avena, Pasas y Miel 300g",310341316471,SNK,SNK-GAL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera\n110,"Agua ""Premium"" Alcalina 600ml",525534192835,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,acastro,acastro\n`,
    );
    expect(file.records[0].fields[1]).toBe(
      'Galletas de Avena, Pasas y Miel 300g',
    );
    expect(file.records[1].fields[1]).toBe('Agua "Premium" Alcalina 600ml');
    expect(file.records[1].lineNumber).toBe(3);
  });

  it('keeps rows with an extra column instead of failing (row 118)', () => {
    const file = readCsv(
      `${header}\n118,Cereal Maíz Azucarado 500g, Pack 2,930103105183,SNK,SNK-GAL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez\n`,
    );
    expect(file.records[0].fields).toHaveLength(10);
  });

  it('does not trim values (row 107)', () => {
    const file = readCsv(
      `${header}\n107,Pan Integral 600g, 863794026546 ,PAN,PAN-MOL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez\n`,
    );
    expect(file.records[0].fields[2]).toBe(' 863794026546 ');
  });

  it('handles CRLF line endings and a UTF-8 BOM', () => {
    const file = readCsv(
      `\uFEFF${header}\r\n1,Leche,778100434956,LAC,LAC-LEC,2026-01-19T13:52:50Z,2026-01-31T14:36:50Z,a,b\r\n`,
    );
    expect(file.header[0]).toBe('Id');
    expect(file.records[0].rawLine.endsWith('b')).toBe(true);
  });

  it('throws on an empty file', () => {
    expect(() => readCsv('')).toThrow('The CSV file is empty');
  });
});
