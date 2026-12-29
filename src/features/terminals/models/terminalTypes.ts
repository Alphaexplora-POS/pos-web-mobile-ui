import type { TerminalDay } from './readingTypes';

export interface Terminal {
  id: string;
  branchId: string;
  name: string;
  deviceId: string | null;
  /** BIR Machine Identification Number. */
  min: string | null;
  /** BIR Permit to Use number, printed on invoices when set. */
  ptuNumber: string | null;
  /** "YYYY-MM-DD" */
  ptuIssuedOn: string | null;
  serialNumber: string | null;
  isActive: boolean;
  /** A tablet holds an access token for this terminal. */
  isPaired: boolean;
  pairedAt: string | null;
  pairedByName: string | null;
  /** Only a few older terminals have their own series; null when it uses the branch's. */
  orSeries: string | null;
  orRangeStart: number | null;
  orRangeEnd: number | null;
  orNextNumber: number | null;
  /** Numbers left in the current range; null when no series is registered. */
  orRemaining: number | null;
  currentBusinessDate: string | null;
  zCounter: number;
  grandAccumulatedTotal: number;
}

/** Live view of one terminal (callflow 3.7a). */
export interface TerminalStatus {
  terminalId: string;
  name: string;
  min: string | null;
  isActive: boolean;
  orSeries: string | null;
  orRemaining: number | null;
  /** The numbers its branch shares between its terminals. */
  branchSeries: BranchSeries | null;
  birAccredited: boolean;
  sessionId: string | null;
  status: 'open' | 'closed';
  cashier: string | null;
  shiftStartedAt: string | null;
  zDoneToday: boolean;
  day: TerminalDay;
}

export interface ShiftReason {
  id: string;
  label: string;
}

/** The invoice numbers a branch shares between its terminals. */
export interface BranchSeries {
  series: string;
  rangeStart: number;
  rangeEnd: number;
  nextNumber: number;
  /** Numbers left in the range. */
  remaining: number;
}

/** Printed on every invoice of the branch. */
export interface InvoiceDetails {
  registeredName: string | null;
  tin: string | null;
  registeredAddress: string | null;
  footer: string | null;
}

export interface InvoiceSettings {
  branchId: string;
  series: BranchSeries | null;
  details: InvoiceDetails;
  /** False: this business prints sales slips without BIR details instead of invoices. Steward support decides. */
  birAccredited: boolean;
}

/** At or below this many numbers left the series is flagged so a new range can be registered in time. */
export const OR_LOW_THRESHOLD = 1000;
