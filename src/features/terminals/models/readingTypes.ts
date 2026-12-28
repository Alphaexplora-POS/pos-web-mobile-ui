/** Why a shift may not start on a terminal right now (null = it may). */
export type DayBlock = 'TERMINAL_BUSY' | 'AWAITING_Z' | 'Z_OVERDUE' | 'DAY_CLOSED';

/** Where a terminal is in its business day, as the server decided it. */
export interface TerminalDay {
  state: 'open' | 'awaiting_z' | 'closed';
  zOverdue: boolean;
  canOpenShift: boolean;
  blockedBy: DayBlock | null;
  /** The day that still needs its Z-reading; null when nothing is waiting to be read. */
  businessDate: string | null;
  endedAt: string | null;
  endedByName: string | null;
  /** Set once the Z is done: when the next shift may start. */
  opensAt: string | null;
}

/** What one payment method took in, after change and refunds. */
export interface MethodTotal {
  name: string;
  type: string;
  amount: number;
}

/** What makes up the expected cash. */
export interface DrawerFigures {
  openingFloat: number | null;
  cashSales: number | null;
  cashRefunds: number | null;
  cashAdditions: number | null;
  cashDisbursements: number | null;
  expectedCash: number | null;
}

interface SalesFigures {
  /** Adds up to the net sales. */
  payments: MethodTotal[];
  grossSales: number | null;
  vatableSales: number | null;
  vat: number | null;
  vatExemptSales: number | null;
  /** VAT senior citizens and PWDs did not pay. */
  vatRemoved: number | null;
  scPwdDiscount: number | null;
  otherDiscounts: number | null;
  voidAmount: number | null;
  refundAmount: number | null;
  netSales: number | null;
}

/** X-reading: one closed shift. */
export interface ShiftReading extends SalesFigures, DrawerFigures {
  businessDate: string;
  cashier: string | null;
  openedAt: string;
  closedAt: string;
  saleCount: number;
  /** Null when the shift was closed without a count. */
  countedCash: number | null;
  cashVariance: number | null;
  varianceNote: string | null;
  /** Counts that were refused before the shift could close. */
  countAttempts: number;
  forceClosed: boolean;
  closedByName: string | null;
}

export interface DayShift {
  sessionId: string;
  cashier: string | null;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt: string | null;
  /** Null while the shift is open, and for shifts closed before X-readings were saved. */
  xReading: ShiftReading | null;
}

/** Everything a manager checks before the Z-reading. */
export interface DayView extends DrawerFigures {
  terminalId: string;
  terminalName: string;
  day: TerminalDay;
  canRunZ: boolean;
  shifts: DayShift[];
  totals: SalesFigures & { saleCount: number; lateSaleCount: number; lateSaleAmount: number };
  expectedCash: number;
  lastCountedCash: number | null;
}

/** Z-reading: one business day of a terminal. */
export interface ZReading extends SalesFigures, DrawerFigures {
  readingId: string;
  readingNumber: number;
  businessDate: string;
  /** Only on a reading that was just run. */
  saleCount?: number;
  /** Only in the history. */
  createdAt?: string;
  lateSaleCount: number;
  lateSaleAmount: number | null;
  countedCash: number | null;
  cashVariance: number | null;
  /** False when the last cashier's count was used. */
  cashRecounted: boolean;
  grandAccumulatedTotal: number | null;
  generatedByName: string | null;
  shifts: DayShift[];
}

export interface ReadingRange {
  from: string;
  to: string;
}

/** Most readings the server returns in one answer. */
export const HISTORY_LIMIT = 100;

/** Per-branch rules for closing (owner and area manager change them). */
export interface EndOfDaySettings {
  branchId: string;
  businessDate: string;
  /** "HH:mm", Manila time. */
  dayCutoff: string;
  /** A saved change that has not started yet, and the business day it starts with. */
  nextDayCutoff: string | null;
  nextDayCutoffFrom: string | null;
  cashVarianceLimit: number;
}

export interface EndOfDayPatch {
  dayCutoff?: string;
  cashVarianceLimit?: number;
}
