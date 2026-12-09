import type { Transaction, TransactionFilters } from './transactionTypes';

const BUSINESS_TIME_ZONE = 'Asia/Manila';

// 'sv-SE' formats as YYYY-MM-DD HH:mm:ss, which spreadsheets sort and parse correctly.
const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('sv-SE', { timeZone: BUSINESS_TIME_ZONE });

const todayInBusinessTimeZone = (): string =>
  new Date().toLocaleDateString('sv-SE', { timeZone: BUSINESS_TIME_ZONE });

const money = (value: number): string => (Number.isFinite(value) ? value.toFixed(2) : '0.00');

// Quotes a value for CSV and blocks spreadsheet formula injection in text cells.
const textCell = (value: string | undefined | null): string => {
  let text = value ?? '';
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const statusLabel = (status: string): string =>
  status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Completed';

const HEADERS = [
  'Date',
  'Branch',
  'Cashier',
  'OR No.',
  'PR No.',
  'Status',
  'Items',
  'Item details',
  'Payment',
  'Subtotal',
  'Discount',
  'Total',
  'Transaction ID',
];

export const transactionsToCsv = (transactions: Transaction[]): string => {
  const rows = transactions.map((t) => [
    textCell(formatDateTime(t.timestamp)),
    textCell(t.branchName),
    textCell(t.employeeName),
    textCell(t.orNumber),
    textCell(t.prNumber),
    textCell(statusLabel(t.status)),
    String(t.items.length),
    textCell(
      t.items
        .map((item) => `${item.quantity} x ${item.productName}${item.variantSku ? ` (${item.variantSku})` : ''}`)
        .join('; '),
    ),
    textCell(t.paymentMethod),
    money(t.subtotal),
    money(t.discountTotal),
    money(t.total),
    textCell(t.id),
  ]);
  // BOM so Excel opens the file as UTF-8.
  return `\uFEFF${[HEADERS.map(textCell), ...rows].map((row) => row.join(',')).join('\r\n')}\r\n`;
};

// The file name says which filter was exported, e.g. transactions_week_2026-12-09.csv
export const transactionsCsvFileName = (filters: TransactionFilters): string =>
  filters.range === 'custom'
    ? `transactions_${filters.startDate || 'start'}_to_${filters.endDate || 'end'}.csv`
    : `transactions_${filters.range}_${todayInBusinessTimeZone()}.csv`;
