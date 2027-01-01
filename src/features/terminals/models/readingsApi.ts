import { apiRequest } from '../../../shared/models/apiClient';
import { toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';
import type { CashCount, DayView, EndOfDayPatch, EndOfDaySettings, ReadingDay, ZReading } from './readingTypes';
import type { DayFilters } from './shiftTypes';

export const fetchTerminalDay = (terminalId: string): Promise<DayView> =>
  apiRequest<DayView>(`/identity/terminals/${terminalId}/day`);

/** Ends the business day, recorded under the signed-in account. Without a count the last cashier's is used. */
export const runZReading = (terminalId: string, count?: { countedCash: number; cashCount?: CashCount }): Promise<ZReading> =>
  apiRequest<ZReading>(`/identity/terminals/${terminalId}/z-reading`, {
    method: 'POST',
    body: JSON.stringify(count ?? {}),
  });

/** Undoes an "End of day" that was chosen by mistake. */
export const reopenTerminalDay = (terminalId: string): Promise<unknown> =>
  apiRequest(`/identity/terminals/${terminalId}/reopen-day`, { method: 'POST', body: '{}' });

/** One saved Z-reading with its shifts. */
export const fetchReading = async (terminalId: string, readingId: string): Promise<ZReading> => {
  const data = await apiRequest<{ readings: ZReading[] }>(`/identity/terminals/${terminalId}/readings?readingId=${readingId}`);
  const [reading] = data.readings ?? [];
  if (!reading) throw new Error('This reading was not found.');
  return reading;
};

export const fetchReadingDays = async (filters: DayFilters, page: number, limit: number): Promise<ServerPage<ReadingDay>> => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  Object.entries(filters).forEach(([key, value]) => value && query.set(key, value));
  return toServerPage<ReadingDay>(await apiRequest<unknown>(`/identity/terminals/reading-days?${query}`), 'days');
};

export const fetchEndOfDaySettings = (branchId: string): Promise<EndOfDaySettings> =>
  apiRequest<EndOfDaySettings>(`/identity/branches/${branchId}/end-of-day`);

export const updateEndOfDaySettings = (branchId: string, patch: EndOfDayPatch): Promise<EndOfDaySettings> =>
  apiRequest<EndOfDaySettings>(`/identity/branches/${branchId}/end-of-day`, { method: 'PATCH', body: JSON.stringify(patch) });
