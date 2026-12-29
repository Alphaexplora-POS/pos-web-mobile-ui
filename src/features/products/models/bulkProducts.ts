import type { Attribute, OptionValue } from './attributeTypes';
import { csvFile, parseCsv, plainCell } from '../../../shared/utils/csv';

export const BULK_MAX_ROWS = 500;

/** One line of the file: one SKU. Lines with the same product name become one product. */
export interface BulkRow {
  /** The line in the spreadsheet; the headings are line 1. */
  row: number;
  name: string;
  category: string;
  sku: string;
  /** Needed for a new product; the rows after the first may leave it empty. */
  price?: number;
  barcode?: string;
  /** The values of its attributes, one column of the file each. */
  options?: OptionValue[];
  cost?: number;
  openingStock?: number;
  batchNumber?: string;
  /** YYYY-MM-DD */
  expiryDate?: string;
  description?: string;
  genericName?: string;
  vatExempt?: boolean;
  requiresPrescription?: boolean;
  trackExpiry?: boolean;
}

type Field = Exclude<keyof BulkRow, 'row' | 'options'>;

export interface BulkError {
  row: number;
  field: string;
  message: string;
}

export interface BulkResult {
  saved: boolean;
  products: number;
  variants: number;
  errors: BulkError[];
  /** Good to know, not wrong: rows that go to a product already in the shop. */
  notes: BulkError[];
}

export interface BulkFile {
  rows: BulkRow[];
  errors: BulkError[];
  /** Headings nobody knows, so a typing mistake does not lose a column silently. */
  unknown: string[];
}

interface Column {
  field: Field;
  /** Set for a column of one of the business's attributes. */
  attributeId?: string;
  heading: string;
  kind: 'text' | 'code' | 'number' | 'date' | 'yesno';
  required?: boolean;
  /** Who gets it in the template. It is read from any file. */
  only?: 'pharmacy' | 'owner';
  /** Other headings people use for it. */
  also?: string[];
}

const COLUMNS: Column[] = [
  { field: 'name', heading: 'Product name', kind: 'text', required: true, also: ['name', 'product'] },
  { field: 'category', heading: 'Category', kind: 'text', required: true },
  { field: 'sku', heading: 'SKU', kind: 'code', required: true },
  { field: 'barcode', heading: 'Barcode', kind: 'code' },
  { field: 'price', heading: 'Price', kind: 'number', only: 'owner', also: ['sellingprice'] },
  { field: 'cost', heading: 'Cost', kind: 'number', only: 'owner', also: ['costprice'] },
  { field: 'openingStock', heading: 'Opening stock', kind: 'number', also: ['stock', 'quantity', 'qty'] },
  { field: 'batchNumber', heading: 'Batch number', kind: 'code', only: 'pharmacy', also: ['batch', 'batchno'] },
  { field: 'expiryDate', heading: 'Expiry date', kind: 'date', only: 'pharmacy', also: ['expiry'] },
  { field: 'genericName', heading: 'Generic name', kind: 'text', only: 'pharmacy' },
  { field: 'requiresPrescription', heading: 'Needs prescription', kind: 'yesno', only: 'pharmacy', also: ['prescription'] },
  { field: 'trackExpiry', heading: 'Has expiry date', kind: 'yesno', only: 'pharmacy', also: ['trackexpiry'] },
  { field: 'vatExempt', heading: 'VAT-exempt', kind: 'yesno' },
  { field: 'description', heading: 'Description', kind: 'text' },
];

const keyOf = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]/g, '').replace('colour', 'color');
const columnByKey = new Map(COLUMNS.flatMap((c) => [c.heading, ...(c.also ?? [])].map((h) => [keyOf(h), c] as const)));

/** An attribute is found by its name, also without the part between brackets: "Waist" for "Waist (inches)". */
const findAttribute = (heading: string, attributes: Attribute[]) => {
  const key = keyOf(heading);
  return key ? attributes.find((a) => keyOf(a.name) === key) ?? attributes.find((a) => keyOf(a.name.replace(/\(.*\)/, '')) === key) : undefined;
};
const findColumn = (heading: string, attributes: Attribute[]): Column | undefined => {
  const own = columnByKey.get(keyOf(heading));
  const attribute = own ? undefined : findAttribute(heading, attributes);
  return own ?? (attribute && { field: 'name', heading: attribute.name, kind: 'text', attributeId: attribute.id });
};
const sameColumn = (a?: Column, b?: Column) => Boolean(a && b && (a.attributeId || b.attributeId ? a.attributeId === b.attributeId : a.field === b.field));

/** What an error is about: a column, an attribute, or all values together. */
export const headingOf = (field: string, attributes: Attribute[]): string =>
  field === 'options' ? 'Values' : COLUMNS.find((c) => c.field === field)?.heading ?? attributes.find((a) => a.id === field)?.name ?? '';

/** Only the headings, so no example product is saved by mistake. */
export const bulkTemplate = (is: { owner: boolean; pharmacy: boolean }, attributes: Attribute[]): string => {
  const headings = COLUMNS.filter((c) => !c.only || is[c.only]).map((c) => c.heading);
  headings.splice(headings.indexOf('Barcode') + 1, 0, ...attributes.map((a) => a.name));
  return csvFile([headings]);
};

/** 1250.5 from "1,250.50" or "₱1250.50", and from "1.250,50" where the comma is the decimal sign; null when unclear. */
export const readNumber = (text: string, decimalComma: boolean): number | null => {
  const plain = text.replace(/[₱\s]/g, '');
  if (/^\d+$/.test(plain)) return Number(plain);
  if (decimalComma && /^(\d+|\d{1,3}(\.\d{3})+),\d+$/.test(plain)) return Number(plain.replace(/\./g, '').replace(',', '.'));
  if (decimalComma && /^\d{1,3}\.\d{3}$/.test(plain)) return null; // 1.250 may be a thousand or a fraction
  if (/^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(plain)) return Number(plain.replace(/,/g, ''));
  return null;
};

const SLASH_DATE = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/;

/** YYYY-MM-DD, or null for a day that does not exist. Excel turns dates into 12/31/2027. */
export const readDate = (text: string, dayFirst: boolean): string | null => {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  const slash = SLASH_DATE.exec(text);
  if (!iso && !slash) return null;
  const [year, month, day] = (iso ? [iso[1], iso[2], iso[3]] : dayFirst ? [slash![3], slash![2], slash![1]] : [slash![3], slash![1], slash![2]]).map(Number);
  const date = new Date(Date.UTC(year < 100 ? 2000 + year : year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.toISOString().slice(0, 10) : null;
};

const YES = ['yes', 'y', 'true', '1', 'x'];
const NO = ['no', 'n', 'false', '0'];

/** "4.80E+12": Excel shortened a long number, and the last digits are gone. */
const shortened = (text: string) => /^\d([.,]\d+)?E\+\d+$/i.test(text);

type Value = string | number | boolean;
const readCell = (text: string, column: Column, how: { decimalComma: boolean; dayFirst: boolean }): { value: Value } | { problem: string } => {
  switch (column.kind) {
    case 'code':
      return shortened(text)
        ? { problem: `Excel changed this number to ${text}. Set the column to Text and type the number again` }
        : { value: text };
    case 'number': {
      const value = readNumber(text, how.decimalComma);
      if (column.field === 'openingStock' && (value === null || !Number.isInteger(value))) return { problem: 'Write a whole number, like 12' };
      if (value === null) return { problem: `"${text}" is not a number. Write it like 1250.50` };
      return { value };
    }
    case 'date': {
      const value = readDate(text, how.dayFirst);
      return value ? { value } : { problem: `"${text}" is not a date. Write it like 2027-12-31` };
    }
    case 'yesno': {
      const answer = text.toLowerCase();
      return YES.includes(answer) ? { value: true } : NO.includes(answer) ? { value: false } : { problem: 'Write yes or no' };
    }
    default:
      return { value: text };
  }
};

/** Reads the file and says what cannot be read. Rules about the shop, such as a used SKU, are checked by the server. */
export const readBulkFile = (text: string, attributes: Attribute[]): BulkFile => {
  const { separator, rows } = parseCsv(text);
  const [headings = [], ...lines] = rows.map((row) => row.map(plainCell));
  const columns = headings.map((h) => findColumn(h, attributes));
  const unknown = headings.filter((h, i) => h && !columns[i]);
  const missing = COLUMNS.filter((c) => c.required && !columns.some((x) => sameColumn(x, c))).map((c) => c.heading);
  const problem = (message: string): BulkFile => ({ rows: [], errors: [{ row: 1, field: '', message }], unknown });
  if (missing.length) return problem(`The first line needs these headings: ${missing.join(', ')}. Use the template.`);
  const twice = columns.find((c, i) => columns.findIndex((x) => sameColumn(x, c)) !== i && c);
  if (twice) return problem(`The heading "${twice.heading}" is there twice.`);

  const filled = lines.map((cells, i) => ({ cells, row: i + 2 })).filter(({ cells }) => cells.some(Boolean));
  if (filled.length === 0) return problem('The file has no products yet. Fill in one line per SKU.');
  if (filled.length > BULK_MAX_ROWS) return problem(`The file has ${filled.length} lines. The limit is ${BULK_MAX_ROWS}; split it into more files.`);

  // One file has one way of writing dates: a first number above 12 can only be a day.
  const dateAt = columns.findIndex((c) => c?.kind === 'date');
  const dayFirst = dateAt >= 0 && filled.some(({ cells }) => Number(SLASH_DATE.exec(cells[dateAt] ?? '')?.[1]) > 12);
  const how = { decimalComma: separator === ';', dayFirst };

  const errors: BulkError[] = [];
  const read = filled.map(({ cells, row }) => {
    const values: Partial<Record<Field, Value>> = {};
    const options: OptionValue[] = [];
    columns.forEach((column, i) => {
      if (!column) return;
      const cell = cells[i] ?? '';
      if (!cell) {
        if (column.required) errors.push({ row, field: column.field, message: 'Fill this in' });
        return;
      }
      if (column.attributeId) {
        options.push({ attributeId: column.attributeId, value: cell });
        return;
      }
      const result = readCell(cell, column, how);
      if ('problem' in result) errors.push({ row, field: column.field, message: result.problem });
      else values[column.field] = result.value;
    });
    return { row, ...values, options } as BulkRow; // an incomplete line has an error above and is never sent
  });
  return { rows: read, errors, unknown };
};
