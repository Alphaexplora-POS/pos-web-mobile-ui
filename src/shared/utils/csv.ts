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
