import { useQuery } from '@tanstack/react-query';
import { fetchEndOfDaySettings, fetchReading, fetchTerminalDay } from '../models/readingsApi';
import { fetchReceipts } from '../models/receiptsApi';
import { fetchCashMovements } from '../models/shiftsApi';
import { TERMINALS_KEY } from './useDayActions';

/** The day a manager is about to close. Never shown from memory: the figures must be the current ones. */
export const useTerminalDay = (terminalId: string, enabled: boolean) =>
  useQuery({
    queryKey: [...TERMINALS_KEY, 'day', terminalId],
    queryFn: () => fetchTerminalDay(terminalId),
    enabled,
    staleTime: 0,
    gcTime: 0,
    refetchInterval: 30_000,
  });

/** A saved Z-reading never changes. */
export const useReading = (terminalId: string, readingId: string) =>
  useQuery({
    queryKey: [...TERMINALS_KEY, 'reading', readingId],
    queryFn: () => fetchReading(terminalId, readingId),
    staleTime: 5 * 60_000,
  });

export const useCashMovements = (shiftId: string) =>
  useQuery({
    queryKey: [...TERMINALS_KEY, 'movements', shiftId],
    queryFn: () => fetchCashMovements(shiftId),
    staleTime: 30_000,
  });

export const useReceipts = (readingId: string) =>
  useQuery({
    queryKey: [...TERMINALS_KEY, 'receipts', readingId],
    queryFn: () => fetchReceipts(readingId),
    staleTime: 60_000,
  });

export const useEndOfDaySettings = (branchId: string) =>
  useQuery({
    queryKey: [...TERMINALS_KEY, 'end-of-day', branchId],
    queryFn: () => fetchEndOfDaySettings(branchId),
    enabled: branchId !== '',
    staleTime: 60_000,
  });
