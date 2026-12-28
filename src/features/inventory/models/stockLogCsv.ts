import { codeCell, csvFile, textCell } from '../../../shared/utils/csv';
import type { AuditLogType, InventoryAuditLog } from './inventoryTypes';

const HEADERS = [
  'Date', 'Time', 'Branch', 'Product', 'Size / color', 'SKU', 'Action', 'Change', 'Before', 'After', 'Reason', 'Done by', 'Reference',
];

/** "2026-12-29 14:05:33" in Manila: sorts and reads as a date in spreadsheets. */
const manilaDateTime = (iso: string): string => new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Manila' });

export const stockLogToCsv = (logs: InventoryAuditLog[]): string =>
  csvFile([
    HEADERS,
    ...logs.map((log) => {
      const [date, time] = manilaDateTime(log.timestamp).split(' ');
      return [
        date,
        time,
        textCell(log.branchName),
        textCell(log.productName),
        textCell(log.variantLabel),
        codeCell(log.variantSku),
        textCell(log.action),
        String(log.quantityChange),
        String(log.quantityBefore),
        String(log.quantityAfter),
        textCell([log.reasonLabel, log.notes].filter(Boolean).join(': ')),
        textCell(log.performedByName),
        textCell(log.reference),
      ];
    }),
  ]);

/** e.g. stock-log_manual_main-branch_2026-12-01_to_2026-12-29.csv */
export const stockLogFileName = (type: AuditLogType, dateFrom: string, dateTo: string, branchName?: string): string => {
  const branch = branchName?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `${['stock-log', type, branch, `${dateFrom}_to_${dateTo}`].filter(Boolean).join('_')}.csv`;
};
