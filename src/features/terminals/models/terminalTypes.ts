import type { TerminalDay } from './readingTypes';

export interface Terminal {
  id: string;
  branchId: string;
  name: string;
  deviceId: string | null;
  /** BIR Machine Identification Number. */
  min: string | null;
  isActive: boolean;
  /** A tablet holds an access token for this terminal. */
  isPaired: boolean;
  pairedAt: string | null;
  pairedByName: string | null;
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

export interface RegisterTerminalInput {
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

/** Below this many numbers left the terminal is flagged so a new range can be registered in time. */
export const OR_LOW_THRESHOLD = 100;
