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

/** The bills and coins behind a counted total. */
export interface CashCount {
  bills: { value: number; qty: number }[];
  /** All the coins together. */
  coins: number;
}

/** The opening cash against what the last shift left in the drawer. */
export interface OpeningCheck {
  /** What the last shift left. */
  expected: number;
  leftBy: string | null;
  /** Negative when the drawer was opened with less. */
  variance: number;
  note: string | null;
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

/** Which invoice numbers were used. Null on readings saved before these were kept. */
export interface InvoiceUsage {
  firstOr: string | null;
  lastOr: string | null;
  /** Counted, never last minus first: terminals can share one series. */
  orCount: number | null;
  /** Sales with an invoice written by hand. */
  manualInvoiceCount: number | null;
  saleCount: number | null;
}

/** What a terminal sold since it was set up. The server works all of it out. */
export interface RunningTotal {
  /** Old readings added net sales; new ones add gross sales. */
  accumulatedBasis: 'gross' | 'net';
  previousAccumulated: number | null;
  resetCounter: number;
}

/** Opening hours against what really happened. A difference is positive when late, null when unknown. */
export interface ReadingHours {
  /** "HH:mm" */
  expectedOpen: string | null;
  expectedClose: string | null;
  actualOpen: string | null;
  actualClose: string | null;
  openDiffMinutes: number | null;
  closeDiffMinutes: number | null;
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
  /** Already inside the refunds; null on older readings. */
  vatOnReturns: number | null;
  netSales: number | null;
}

/** X-reading: one closed shift. */
export interface ShiftReading extends SalesFigures, DrawerFigures, InvoiceUsage {
  businessDate: string;
  cashier: string | null;
  openedAt: string;
  closedAt: string;
  /** Null when the shift was closed without a count. */
  countedCash: number | null;
  /** Null when only the total was typed, and on older readings. */
  cashCount?: CashCount | null;
  cashVariance: number | null;
  /** Null when there was nothing to compare with: the first shift after a Z-reading, and older readings. */
  openingCheck?: OpeningCheck | null;
  /** Put in the vault after the count, so it does not change the count or the difference. */
  vaultDeposit: number | null;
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
  forceCloseReason?: string | null;
  openingFloat?: number | null;
  openingCheck?: OpeningCheck | null;
  /** Null while the shift is open, and for shifts closed before X-readings were saved. */
  xReading: ShiftReading | null;
}

/** The day while it is still going on. */
export interface DayTotals extends SalesFigures, InvoiceUsage, RunningTotal {
  lateSaleCount: number;
  lateSaleAmount: number;
  grandTotalSoFar: number;
}

/** Everything a manager checks before the Z-reading. */
export interface DayView extends DrawerFigures {
  terminalId: string;
  terminalName: string;
  day: TerminalDay;
  canRunZ: boolean;
  shifts: DayShift[];
  totals: DayTotals;
  /** Already taken out of the expected cash. */
  vaultDeposits: number | null;
  hours: ReadingHours | null;
  expectedCash: number;
  lastCountedCash: number | null;
}

/** Z-reading: one business day of a terminal. */
export interface ZReading extends SalesFigures, DrawerFigures, InvoiceUsage, RunningTotal {
  readingId: string;
  readingNumber: number;
  businessDate: string;
  /** Only in the history. */
  createdAt?: string;
  lateSaleCount: number;
  lateSaleAmount: number | null;
  countedCash: number | null;
  /** Null when only the total was typed, and on older readings. */
  cashCount?: CashCount | null;
  cashVariance: number | null;
  /** Of all its shifts; already taken out of the expected cash. */
  vaultDeposits: number | null;
  hours: ReadingHours | null;
  /** False when the last cashier's count was used. */
  cashRecounted: boolean;
  grandAccumulatedTotal: number | null;
  generatedByName: string | null;
  shifts: DayShift[];
}

/** One terminal on one business day, as a row in the list. */
export interface ReadingDay {
  terminalId: string;
  terminalName: string | null;
  branchId: string;
  branchName: string | null;
  min: string | null;
  ptuNumber: string | null;
  ptuIssuedOn: string | null;
  birAccredited: boolean;
  businessDate: string | null;
  /** done: it has its Z-reading. */
  state: 'open' | 'awaiting_z' | 'overdue' | 'done';
  readingId: string | null;
  readingNumber: number | null;
  /** Set when it is a second Z-reading of the same day. */
  addsToReadingId: string | null;
  generatedByName: string | null;
  shiftCount: number;
  cashiers: string[];
  /** Shifts whose cash, or opening cash, was not right. A day can balance while its shifts do not. */
  shiftsOff: number;
  openShift: { sessionId: string; cashier: string | null } | null;
  /** Null until the Z-reading. */
  netSales: number | null;
  cashVariance: number | null;
  vaultDeposits: number | null;
}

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
  /** Opening hours as "HH:mm", both or none. They only inform; nothing is blocked. */
  opensAt: string | null;
  closesAt: string | null;
  /** Off: the tablet has no inventory screen, and stock can only be changed in the back office. */
  tabletInventory: boolean;
  /** On: cashiers do not see sales totals or expected cash on the tablet. */
  hideCashierTotals: boolean;
  /** Off: a sale is paid with one method on the tablet. */
  splitPayment: boolean;
}

/** Only an owner may send the last three. */
export type EndOfDayPatch = Partial<
  Pick<EndOfDaySettings, 'dayCutoff' | 'cashVarianceLimit' | 'opensAt' | 'closesAt' | 'tabletInventory' | 'hideCashierTotals' | 'splitPayment'>
>;
