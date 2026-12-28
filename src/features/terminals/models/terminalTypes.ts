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
  /** The terminal's own series; null when it uses the branch's. */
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
  sessionId: string | null;
  status: 'open' | 'closed';
  cashier: string | null;
  shiftStartedAt: string | null;
  zDoneToday: boolean;
  day: TerminalDay;
}

/** Optional BIR details of one machine; an empty text clears them. */
export interface MachineDetails {
  ptuNumber?: string;
  serialNumber?: string;
}

export interface TerminalPatch extends MachineDetails {
  name?: string;
  min?: string;
  isActive?: boolean;
}

export interface RegisterTerminalInput extends MachineDetails {
  branchId: string;
  name: string;
  min: string;
  deviceId?: string;
}

/** One-time code typed on the tablet. The server keeps only a hash, so it cannot be shown again. */
export interface PairingCode {
  terminalId: string;
  code: string;
  expiresAt: string;
}

export interface OrSeriesInput {
  series: string;
  rangeStart: number;
  rangeEnd: number;
  /** Continue numbering from here instead of the first number of the range. */
  nextNumber?: number;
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
  /** Not reserved by any tablet yet. */
  remaining: number;
}

/** Printed on every invoice of the branch. */
export interface InvoiceDetails {
  registeredName: string | null;
  tin: string | null;
  registeredAddress: string | null;
  footer: string | null;
}

/** Numbers one tablet reserved so it can sell with no internet. */
export interface InvoiceBlock {
  id: string;
  terminalId: string;
  terminalName: string;
  series: string;
  rangeStart: number;
  rangeEnd: number;
  reservedAt: string;
  /** How many of them are on a sale the server has. */
  used: number;
}

export interface InvoiceSettings {
  branchId: string;
  series: BranchSeries | null;
  details: InvoiceDetails;
  blocks: InvoiceBlock[];
}

/** An empty text clears the field. */
export type InvoiceDetailsInput = { [K in keyof InvoiceDetails]: string };

/** At or below this many numbers left the series is flagged so a new range can be registered in time. */
export const OR_LOW_THRESHOLD = 1000;
