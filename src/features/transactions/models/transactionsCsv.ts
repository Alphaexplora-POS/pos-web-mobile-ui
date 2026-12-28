import { textCell } from '../../../shared/utils/csv';
import { paidWith } from './payments';
import type { PaymentLine, Transaction, TransactionFilters } from './transactionTypes';

const BUSINESS_TIME_ZONE = 'Asia/Manila';

// 'sv-SE' formats as YYYY-MM-DD HH:mm:ss, which spreadsheets sort and parse correctly.
const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('sv-SE', { timeZone: BUSINESS_TIME_ZONE });

const todayInBusinessTimeZone = (): string =>
  new Date().toLocaleDateString('sv-SE', { timeZone: BUSINESS_TIME_ZONE });

const money = (value: number): string => (Number.isFinite(value) ? value.toFixed(2) : '0.00');

const statusLabel = (status: string): string =>
  status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Completed';

const paymentText = ({ method, amount, reference }: PaymentLine): string =>
  `${method} ${money(amount)}${reference ? ` (${reference})` : ''}`;

const HEADERS = [
  'Date',
  'Branch',
  'Cashier',
  'Invoice No.',
  'Manual Invoice No.',
  'Invoice date',
  'PR No.',
  'Status',
  'Items',
  'Item details',
  'Payment',
  'Payment details',
  'Subtotal',
  'Less VAT',
  'Discount',
  'Discount type',
  'ID No.',
  'ID name',
  'VAT-exempt sales',
  'Total',
  'Transaction ID',
];

export const transactionsToCsv = (transactions: Transaction[]): string => {
  const rows = transactions.map((t) => [
    textCell(formatDateTime(t.timestamp)),
    textCell(t.branchName),
    textCell(t.employeeName),
    textCell(t.orNumber),
    textCell(t.manualInvoiceNumber),
    textCell(t.issuedAt ? formatDateTime(t.issuedAt) : ''),
    textCell(t.prNumber),
    textCell(statusLabel(t.status)),
    String(t.items.length),
    textCell(
      t.items
        .map((item) => `${item.quantity} x ${item.productName}${item.variantSku ? ` (${item.variantSku})` : ''}`)
        .join('; '),
    ),
    textCell(paidWith(t.payments)),
    textCell(t.payments.map(paymentText).join('; ')),
    money(t.subtotal),
    money(t.vatRemoved),
    money(t.discountTotal),
    textCell(t.discountLabel),
    textCell(t.discountIdNumber),
    textCell(t.discountHolder),
    money(t.vatExemptSales),
    money(t.total),
    textCell(t.id),
  ]);
  // BOM so Excel opens the file as UTF-8.
  return `\uFEFF${[HEADERS.map(textCell), ...rows].map((row) => row.join(',')).join('\r\n')}\r\n`;
};

// Export limits (agreed with the team): at most 2 months per export, at most 10,000 rows.
export const EXPORT_MAX_MONTHS = 2;
export const EXPORT_MAX_ROWS = 10_000;

// Same day N months later, clamped to the month's last day (e.g. Dec 31 + 2 months = Feb 28/29).
const addMonths = (ymd: string, months: number): string => {
  const [y, m, d] = ymd.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
};

// Today / Week / Month are always within the limit; a custom range may span at most
// EXPORT_MAX_MONTHS months (e.g. Oct 1 – Nov 30 is fine, Oct 1 – Dec 1 is not).
export const exportRangeError = (filters: TransactionFilters): string | null => {
  if (filters.search || filters.range !== 'custom' || !filters.startDate || !filters.endDate) return null;
  if (filters.endDate >= addMonths(filters.startDate, EXPORT_MAX_MONTHS)) {
    return `Export up to ${EXPORT_MAX_MONTHS} months at a time. Choose a shorter date range.`;
  }
  return null;
};

const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// The file name says which filter was exported, e.g. transactions_week_2026-12-09.csv or,
// with a branch selected, transactions_main-branch_week_2026-12-09.csv
export const transactionsCsvFileName = (filters: TransactionFilters, branchName?: string): string => {
  const branchPart = filters.branchId && branchName ? `_${slug(branchName) || 'branch'}` : '';
  if (filters.search) return `transactions${branchPart}_search-${slug(filters.search) || 'number'}_${todayInBusinessTimeZone()}.csv`;
  return filters.range === 'custom'
    ? `transactions${branchPart}_${filters.startDate || 'start'}_to_${filters.endDate || 'end'}.csv`
    : `transactions${branchPart}_${filters.range}_${todayInBusinessTimeZone()}.csv`;
};
