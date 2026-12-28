/** Quotes a value for CSV and blocks spreadsheet formula injection in text cells. */
export const textCell = (value: string | undefined | null): string => {
  let text = value ?? '';
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** A SKU or barcode, written as ="0480..." so Excel keeps the zeros in front and does not round long numbers. */
export const codeCell = (value: string | undefined | null): string =>
  /^[\w./ -]+$/.test(value ?? '') ? `"=""${value}"""` : textCell(value);

/** Rows of finished cells as one file. The BOM makes Excel open it as UTF-8. */
export const csvFile = (rows: string[][]): string => `\uFEFF${rows.map((row) => row.join(',')).join('\r\n')}\r\n`;

/** The text of a CSV file. Excel saves UTF-8, UTF-16 or, for "CSV (Comma delimited)", the old Windows letters. */
export const decodeCsv = (bytes: ArrayBuffer): string => {
  const [a, b] = new Uint8Array(bytes);
  if (a === 0xff && b === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
};

/** What separates the cells: Excel uses a semicolon where the comma is the decimal sign. */
const separatorOf = (firstLine: string): string => {
  const outsideQuotes = firstLine.replace(/"[^"]*"/g, '');
  const count = (sign: string) => outsideQuotes.split(sign).length;
  return [',', ';', '\t'].reduce((best, sign) => (count(sign) > count(best) ? sign : best));
};

export interface ParsedCsv {
  separator: string;
  /** Every line as a spreadsheet counts them, empty ones included. */
  rows: string[][];
}

/** Cells may hold quotes, separators and line breaks when they are in quotes. */
export const parseCsv = (file: string): ParsedCsv => {
  let text = file.replace(/^\uFEFF/, '');
  const named = /^sep=(.)\r?\n/i.exec(text); // a first line some spreadsheets write; they do not count it
  if (named) text = text.slice(named[0].length);
  const separator = named?.[1] ?? separatorOf(text.split(/\r?\n/, 1)[0]);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const endCell = () => { row.push(cell); cell = ''; };
  const endRow = () => { endCell(); rows.push(row); row = []; };

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i += 1; }
      else quoted = false;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === separator) endCell();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      endRow();
    } else cell += c;
  }
  if (cell !== '' || row.length > 0) endRow();
  return { separator, rows };
};

/** A cell as typed: without spaces around it, and without what textCell and codeCell add. */
export const plainCell = (cell: string | undefined): string => {
  const text = (cell ?? '').trim();
  return (/^="([^"]*)"$/.exec(text)?.[1] ?? text.replace(/^'(?=[=+\-@])/, '')).trim();
};
