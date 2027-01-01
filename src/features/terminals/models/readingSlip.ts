import { center, row, rule, sign, text, title, type SlipLine } from '../../../shared/models/slip';
import { formatBusinessDate, formatManilaTime, formatMoney, openingIsOff, overShortLabel, sinceOpeningTitle } from './readingFormat';
import type { DayView, DrawerFigures, InvoiceUsage, RunningTotal, ShiftReading, ZReading } from './readingTypes';

export interface SlipHeader {
  business: string;
  branch: string;
  terminal: string;
  min: string | null;
  ptuNumber: string | null;
  ptuIssuedOn: string | null;
  /** False: no MIN and no permit. */
  birAccredited: boolean;
}

type AnyReading = ShiftReading | ZReading | DayView['totals'];

const minus = (v: number | null) => (v ? -v : v);
/** A line only when there is something to show; older readings and older servers leave it out. */
const known = <T>(value: T | null | undefined, line: (value: T) => SlipLine): SlipLine[] =>
  value === null || value === undefined ? [] : [line(value)];

export const head = (h: SlipHeader, name: string, reprint: boolean): SlipLine[] => [
  ...(reprint ? [title('*** REPRINT ***')] : []),
  ...(h.business ? [title(h.business)] : []),
  ...[
    h.branch,
    h.terminal,
    ...(h.birAccredited
      ? [
          h.min && `MIN: ${h.min}`,
          h.ptuNumber && `PTU No.: ${h.ptuNumber}`,
          h.ptuNumber && h.ptuIssuedOn && `PTU issued: ${formatBusinessDate(h.ptuIssuedOn)}`,
        ]
      : []),
  ].flatMap((line) => (line ? [center(line)] : [])),
  rule,
  title(name),
];

/** Ends with a rule. Nothing at all for a reading saved before the numbers were kept. */
const invoices = (r: InvoiceUsage): SlipLine[] => {
  const lines = [
    ...known(r.saleCount, (v) => row('Sales recorded', String(v))),
    ...known(r.firstOr, (v) => row('First invoice', v)),
    ...known(r.lastOr, (v) => row('Last invoice', v)),
    ...known(r.orCount, (v) => row('Invoices used', String(v))),
    ...known(r.manualInvoiceCount, (v) => row('Handwritten invoices', String(v))),
  ];
  return lines.length ? [title('INVOICES'), ...lines, rule] : [];
};

const sales = (r: AnyReading): SlipLine[] => [
  title('SALES'),
  row('Gross sales', formatMoney(r.grossSales)),
  row('VATable sales', formatMoney(r.vatableSales)),
  row('VAT (12%)', formatMoney(r.vat)),
  row('VAT-exempt sales', formatMoney(r.vatExemptSales)),
  row('Less VAT (SC/PWD)', formatMoney(r.vatRemoved)),
  row('SC/PWD discount', formatMoney(r.scPwdDiscount)),
  row('Other discounts', formatMoney(r.otherDiscounts)),
  row('Voids', formatMoney(r.voidAmount)),
  row('Refunds', formatMoney(r.refundAmount)),
  ...known(r.vatOnReturns, (v) => row('  VAT on return', formatMoney(v))),
  row('NET SALES', formatMoney(r.netSales), true),
];

const lateSales = ({ lateSaleCount, lateSaleAmount }: Pick<ZReading, 'lateSaleCount' | 'lateSaleAmount'>): SlipLine[] =>
  lateSaleCount > 0 ? [text(`Includes ${lateSaleCount} late sale(s) from an earlier day: ${formatMoney(lateSaleAmount)}`)] : [];

const payments = (r: AnyReading): SlipLine[] => [
  title('PAYMENTS RECEIVED'),
  ...r.payments.map((p) => row(p.name, formatMoney(p.amount))),
  row('TOTAL', formatMoney(r.netSales), true),
];

/** Ends with a rule. */
const sinceOpening = (r: RunningTotal & { grossSales: number | null; netSales: number | null }, total: number | null, name: string): SlipLine[] =>
  total === null
    ? []
    : [
        title(sinceOpeningTitle(r).toUpperCase()),
        ...known(r.previousAccumulated, (v) => row('Previous total', formatMoney(v))),
        r.accumulatedBasis === 'gross' ? row('Plus gross sales', formatMoney(r.grossSales)) : row('Plus net sales', formatMoney(r.netSales)),
        row(name, formatMoney(total), true),
        ...known(r.resetCounter, (v) => row('Reset counter', String(v))),
        rule,
      ];

/** `deposits`: only a Z takes them out of the expected cash. */
const drawer = (r: DrawerFigures & Pick<ZReading, 'countedCash' | 'cashVariance'>, deposits: number | null): SlipLine[] => [
  title('CASH DRAWER'),
  row('Opening cash', formatMoney(r.openingFloat)),
  row('Cash sales', formatMoney(r.cashSales)),
  row('Cash in', formatMoney(r.cashAdditions)),
  row('Cash out', formatMoney(minus(r.cashDisbursements))),
  row('Cash refunds', formatMoney(minus(r.cashRefunds))),
  ...(deposits ? [row('Vault deposits', formatMoney(-deposits))] : []),
  row('Expected cash', formatMoney(r.expectedCash)),
  row('Counted cash', r.countedCash === null ? 'Not counted' : formatMoney(r.countedCash)),
  ...(r.cashVariance === null ? [] : [row(overShortLabel(r.cashVariance).toUpperCase(), formatMoney(Math.abs(r.cashVariance)), true)]),
];

/** Starts with a rule. Nothing when only the total was typed. */
const cashCount = ({ cashCount: count, countedCash }: Pick<ZReading, 'cashCount' | 'countedCash'>): SlipLine[] =>
  count
    ? [
        rule,
        title('CASH COUNT'),
        ...count.bills.map((b) => row(`${b.value} x ${b.qty}`, formatMoney(b.value * b.qty))),
        row('Coins', formatMoney(count.coins)),
        row('TOTAL', formatMoney(countedCash), true),
      ]
    : [];

export const foot = (signers: string[]): SlipLine[] => [
  ...signers.map(sign),
  center(`Printed ${formatManilaTime(new Date().toISOString())}`),
];

// Same content as the tablet's slips (ReadingSlip.kt in pos-kotlin-ui). The agreed lines are in
// docs/richard-slip-lines.md, next to the repos: change all three together.

/** One closed shift. */
export const xReadingSlip = (r: ShiftReading, header: SlipHeader, reprint: boolean): SlipLine[] => [
  ...head(header, 'X-READING', reprint),
  rule,
  row('Business date', formatBusinessDate(r.businessDate)),
  row('Cashier', r.cashier ?? ''),
  row('Opened', formatManilaTime(r.openedAt)),
  row('Closed', formatManilaTime(r.closedAt)),
  rule,
  ...invoices(r),
  ...sales(r),
  rule,
  ...payments(r),
  rule,
  ...drawer(r, null),
  ...(r.vaultDeposit
    ? [
        row('Vault deposit', formatMoney(r.vaultDeposit)),
        ...known(r.countedCash, (counted) => row('Left in drawer', formatMoney(counted - (r.vaultDeposit ?? 0)))),
      ]
    : []),
  ...(r.varianceNote ? [text(`Note: ${r.varianceNote}`)] : []),
  ...(openingIsOff(r.openingCheck)
    ? [
        row('Last shift left', formatMoney(r.openingCheck.expected)),
        row(`Opening ${overShortLabel(r.openingCheck.variance)}`.toUpperCase(), formatMoney(Math.abs(r.openingCheck.variance)), true),
        ...(r.openingCheck.note ? [text(`Opening note: ${r.openingCheck.note}`)] : []),
      ]
    : []),
  ...(r.closedByName && r.closedByName !== r.cashier ? [text(`Closed by: ${r.closedByName}`)] : []),
  ...cashCount(r),
  ...foot(['Cashier', 'Received by']),
];

/** The day's totals while selling goes on. It leaves out the drawer: the cash is counted without seeing what is expected. */
export const totalsSlip = ({ day, totals: r }: Pick<DayView, 'day' | 'totals'>, header: SlipHeader, printedBy: string): SlipLine[] => [
  ...head(header, 'X-READING', false),
  center('Totals so far, day not closed'),
  rule,
  row('Business date', formatBusinessDate(day.businessDate)),
  row('Printed by', printedBy),
  rule,
  ...invoices(r),
  ...sales(r),
  ...lateSales(r),
  rule,
  ...payments(r),
  rule,
  ...sinceOpening(r, r.grandTotalSoFar, 'TOTAL SO FAR'),
  ...foot([]),
];

/** The Z-reading that ends the business day, with one block per shift. */
export const zReadingSlip = (r: ZReading, header: SlipHeader, reprint: boolean): SlipLine[] => [
  ...head(header, 'Z-READING', reprint),
  rule,
  row('Z number', String(r.readingNumber)),
  row('Business date', formatBusinessDate(r.businessDate)),
  row('Run by', r.generatedByName ?? ''),
  rule,
  ...invoices(r),
  ...sales(r),
  ...lateSales(r),
  rule,
  ...payments(r),
  rule,
  ...sinceOpening(r, r.grandAccumulatedTotal, 'NEW TOTAL'),
  ...drawer(r, r.vaultDeposits),
  ...(r.cashRecounted ? [] : [text("Cash is the last cashier's count")]),
  ...cashCount(r),
  ...(r.shifts.length ? [rule, title('SHIFTS')] : []),
  ...r.shifts.flatMap(({ cashier, xReading: x }) => [
    text(cashier ?? ''),
    row('  Net sales', formatMoney(x?.netSales)),
    row(`  ${overShortLabel(x?.cashVariance ?? null)}`, x?.cashVariance == null ? '-' : formatMoney(Math.abs(x.cashVariance))),
  ]),
  ...foot(['Manager']),
];
