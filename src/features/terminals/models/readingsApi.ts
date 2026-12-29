import { apiRequest } from '../../../shared/models/apiClient';
import { HISTORY_LIMIT } from './readingTypes';
import type { CashCount, DayView, EndOfDayPatch, EndOfDaySettings, ReadingRange, ZReading } from './readingTypes';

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

export const fetchReadings = async (terminalId: string, { from, to }: ReadingRange): Promise<ZReading[]> => {
  const query = new URLSearchParams({ limit: String(HISTORY_LIMIT) });
  if (from) query.set('dateFrom', from);
  if (to) query.set('dateTo', to);
  const data = await apiRequest<{ readings: ZReading[] }>(`/identity/terminals/${terminalId}/readings?${query}`);
  return data.readings ?? [];
};

export const fetchEndOfDaySettings = (branchId: string): Promise<EndOfDaySettings> =>
  apiRequest<EndOfDaySettings>(`/identity/branches/${branchId}/end-of-day`);

export const updateEndOfDaySettings = (branchId: string, patch: EndOfDayPatch): Promise<EndOfDaySettings> =>
  apiRequest<EndOfDaySettings>(`/identity/branches/${branchId}/end-of-day`, { method: 'PATCH', body: JSON.stringify(patch) });
