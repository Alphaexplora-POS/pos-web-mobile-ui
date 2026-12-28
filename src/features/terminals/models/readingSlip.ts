import { formatBusinessDate, formatManilaTime, formatMoney, overShortLabel } from './readingFormat';
import type { DrawerFigures, ShiftReading, ZReading } from './readingTypes';

export interface SlipHeader {
  business: string;
  branch: string;
  terminal: string;
  min: string | null;
}

/** A printed line: a rule, a centred title, plain text, a label with its value, or a signature line. */
export type SlipLine =
  | { kind: 'rule' }
  | { kind: 'title' | 'text' | 'sign'; text: string }
  | { kind: 'row'; label: string; value: string; bold?: boolean };

const rule: SlipLine = { kind: 'rule' };
const title = (text: string): SlipLine => ({ kind: 'title', text });
const text = (value: string): SlipLine => ({ kind: 'text', text: value });
const row = (label: string, value: string, bold = false): SlipLine => ({ kind: 'row', label, value, bold });
const minus = (v: number | null) => (v ? -v : v);

const head = (h: SlipHeader, name: string, reprint: boolean): SlipLine[] => [
  ...(reprint ? [title('*** REPRINT ***')] : []),
  ...[h.business, h.branch, h.terminal, h.min ? `MIN: ${h.min}` : ''].filter(Boolean).map(title),
  rule,
  title(name),
  rule,
];

const sales = (r: ShiftReading | ZReading): SlipLine[] => [
  ...(r.saleCount === undefined ? [] : [row('Sales recorded', String(r.saleCount))]),
  row('Gross sales', formatMoney(r.grossSales)),
  row('VATable sales', formatMoney(r.vatableSales)),
  row('VAT (12%)', formatMoney(r.vat)),
  row('VAT-exempt sales', formatMoney(r.vatExemptSales)),
  row('Less VAT (SC/PWD)', formatMoney(r.vatRemoved)),
  row('SC/PWD discount', formatMoney(r.scPwdDiscount)),
  row('Other discounts', formatMoney(r.otherDiscounts)),
  row('Voids', formatMoney(r.voidAmount)),
  row('Refunds', formatMoney(r.refundAmount)),
  row('NET SALES', formatMoney(r.netSales), true),
];

const payments = (r: ShiftReading | ZReading): SlipLine[] => [
  title('PAYMENTS RECEIVED'),
  ...r.payments.map((p) => row(p.name, formatMoney(p.amount))),
  row('TOTAL', formatMoney(r.netSales), true),
];

const drawerLines = (r: DrawerFigures): SlipLine[] => [
  title('CASH DRAWER'),
  row('Opening cash', formatMoney(r.openingFloat)),
  row('Cash sales', formatMoney(r.cashSales)),
  row('Cash in', formatMoney(r.cashAdditions)),
  row('Cash out', formatMoney(minus(r.cashDisbursements))),
  row('Cash refunds', formatMoney(minus(r.cashRefunds))),
];

const drawer = (r: ShiftReading | ZReading): SlipLine[] => [
  ...drawerLines(r),
  row('Expected cash', formatMoney(r.expectedCash)),
  row('Counted cash', r.countedCash === null ? 'Not counted' : formatMoney(r.countedCash)),
  ...(r.cashVariance === null ? [] : [row(overShortLabel(r.cashVariance).toUpperCase(), formatMoney(Math.abs(r.cashVariance)), true)]),
];

const foot = (signers: string[]): SlipLine[] => [
  ...signers.map((s): SlipLine => ({ kind: 'sign', text: s })),
  text(`Printed ${formatManilaTime(new Date().toISOString())}`),
];

/** Same content as the tablet's slip (ReadingSlip.kt in pos-kotlin-ui): change them together. */
export const xReadingSlip = (r: ShiftReading, header: SlipHeader, reprint: boolean): SlipLine[] => [
  ...head(header, 'X-READING', reprint),
  row('Business date', formatBusinessDate(r.businessDate)),
  row('Cashier', r.cashier ?? ''),
  row('Opened', formatManilaTime(r.openedAt)),
  row('Closed', formatManilaTime(r.closedAt)),
  rule,
  ...sales(r),
  rule,
  ...payments(r),
  rule,
  ...drawer(r),
  ...(r.varianceNote ? [text(`Note: ${r.varianceNote}`)] : []),
  ...(r.closedByName && r.closedByName !== r.cashier ? [text(`Closed by: ${r.closedByName}`)] : []),
  ...foot(['Cashier', 'Received by']),
];

export const zReadingSlip = (r: ZReading, header: SlipHeader, reprint: boolean): SlipLine[] => [
  ...head(header, 'Z-READING', reprint),
  row('Z number', String(r.readingNumber)),
  row('Business date', formatBusinessDate(r.businessDate)),
  row('Run by', r.generatedByName ?? ''),
  rule,
  ...sales(r),
  ...(r.lateSaleCount > 0 ? [text(`Includes ${r.lateSaleCount} late sale(s) from an earlier day: ${formatMoney(r.lateSaleAmount)}`)] : []),
  rule,
  ...payments(r),
  rule,
  ...(r.grandAccumulatedTotal === null
    ? []
    : [
        row('Previous total', formatMoney(r.grandAccumulatedTotal - (r.netSales ?? 0))),
        row('GRAND TOTAL', formatMoney(r.grandAccumulatedTotal), true),
        rule,
      ]),
  ...drawer(r),
  ...(r.cashRecounted ? [] : [text("Cash is the last cashier's count")]),
  ...(r.shifts.length ? [rule, title('SHIFTS')] : []),
  ...r.shifts.flatMap(({ cashier, xReading: x }) => [
    text(cashier ?? ''),
    row('Net sales', formatMoney(x?.netSales)),
    row(overShortLabel(x?.cashVariance ?? null), x?.cashVariance == null ? '-' : formatMoney(Math.abs(x.cashVariance))),
  ]),
  ...foot(['Manager']),
];
