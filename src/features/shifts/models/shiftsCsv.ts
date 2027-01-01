import { csvFile, textCell } from '../../../shared/utils/csv';
import { overShortLabel } from '../../terminals/models/readingFormat';
import { closedHow, type ShiftFilters, type ShiftLog } from './shiftTypes';

const HEADERS = [
  'Business day', 'Branch', 'Terminal', 'Cashier', 'Status', 'Opened', 'Closed', 'Closed by', 'Force-close reason', 'Opening cash', 'Expected cash',
  'Counted cash', 'Difference', 'Over or short', 'Vault deposit', 'Counts that did not match', 'Note', 'Sales', 'Net sales',
  'Left by the last shift', 'Opening difference', 'Opening note',
];

// 'sv-SE' formats as YYYY-MM-DD HH:mm:ss, which spreadsheets sort and parse correctly.
const manilaDateTime = (iso: string | null): string => (iso ? new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Manila' }) : '');
const money = (value: number | null): string => (value === null ? '' : value.toFixed(2));

export const shiftsToCsv = (shifts: ShiftLog[]): string =>
  csvFile([
    HEADERS,
    ...shifts.map((s) => [
      s.businessDate ?? '',
      textCell(s.branchName),
      textCell(s.terminalName),
      textCell(s.cashier),
      textCell(closedHow(s)),
      manilaDateTime(s.openedAt),
      manilaDateTime(s.closedAt),
      textCell(s.closedByName),
      textCell(s.forceCloseReason),
      money(s.openingFloat),
      money(s.expectedCash),
      money(s.countedCash),
      money(s.cashVariance),
      s.status === 'open' ? '' : overShortLabel(s.cashVariance),
      money(s.vaultDeposit),
      String(s.countAttempts),
      textCell(s.note),
      s.saleCount === null ? '' : String(s.saleCount),
      money(s.netSales),
      money(s.openingCheck?.expected ?? null),
      money(s.openingCheck?.variance ?? null),
      textCell(s.openingCheck?.note ?? null),
    ]),
  ]);

const slug = (text = ''): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** e.g. shift-logs_main-branch_2026-12-01_to_2026-12-29.csv */
export const shiftsFileName = ({ dateFrom, dateTo }: ShiftFilters, branchName?: string): string => {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Manila' });
  return `${['shift-logs', slug(branchName), `${dateFrom || 'start'}_to_${dateTo || today}`].filter(Boolean).join('_')}.csv`;
};
