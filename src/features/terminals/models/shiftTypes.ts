import type { OpeningCheck } from './readingTypes';

/** One shift of a cashier, open or closed. The figures are null while it is open, and on shifts from before X-readings. */
export interface ShiftLog {
  id: string;
  branchId: string;
  branchName: string | null;
  terminalId: string | null;
  terminalName: string | null;
  cashier: string | null;
  status: 'open' | 'closed';
  businessDate: string | null;
  openedAt: string;
  closedAt: string | null;
  openingFloat: number | null;
  /** Against what the last shift left. Null when there was nothing to compare with. */
  openingCheck?: OpeningCheck | null;
  countedCash: number | null;
  expectedCash: number | null;
  cashVariance: number | null;
  vaultDeposit: number | null;
  note: string | null;
  /** Counts that did not match before the shift could close. */
  countAttempts: number;
  needsReview: boolean;
  endedDay: boolean;
  /** Closed for the next cashier, not for the day. */
  handover: boolean;
  forceClosed: boolean;
  forceCloseReason: string | null;
  closedByName: string | null;
  saleCount: number | null;
  netSales: number | null;
}

/** An empty text means no filter. Dates are business days, "YYYY-MM-DD". */
export interface DayFilters {
  /** The day of one shift, from a link. */
  shiftId: string;
  branchId: string;
  terminalId: string;
  employeeId: string;
  /** open: no Z-reading yet. */
  status: '' | 'open' | 'done';
  dateFrom: string;
  dateTo: string;
}

export const NO_FILTERS: DayFilters = { shiftId: '', branchId: '', terminalId: '', employeeId: '', status: '', dateFrom: '', dateTo: '' };

export interface CashMovement {
  id: string;
  type: 'addition' | 'disbursement' | 'vault_deposit';
  amount: number;
  reasonLabel: string | null;
  notes: string | null;
  performedByName: string | null;
  createdAt: string;
}

export const MOVEMENT_LABELS: Record<CashMovement['type'], string> = {
  addition: 'Cash in',
  disbursement: 'Cash out',
  vault_deposit: 'Vault deposit',
};

/** How a shift ended, in plain words. */
export const closedHow = (s: ShiftLog): string => {
  if (s.status === 'open') return 'Still open';
  if (s.forceClosed) return 'Force-closed';
  if (s.endedDay) return 'Closed, end of day';
  return s.handover ? 'Closed for the next cashier' : 'Closed';
};
