import { useQuery } from '@tanstack/react-query';
import { fetchEndOfDaySettings, fetchReadings, fetchTerminalDay } from '../models/readingsApi';
import type { ReadingRange } from '../models/readingTypes';
import { fetchReceipts } from '../models/receiptsApi';
import { TERMINALS_KEY } from './useTerminalsViewModel';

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

export const useReadingHistory = (terminalId: string, range: ReadingRange) =>
  useQuery({
    queryKey: [...TERMINALS_KEY, 'readings', terminalId, range.from, range.to],
    queryFn: () => fetchReadings(terminalId, range),
    staleTime: 60_000,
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
