import { apiRequest } from '../../../shared/models/apiClient';
import { toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';
import type { CashMovement, DayFilters, ShiftLog } from './shiftTypes';

const fetchShiftsPage = async ({ shiftId, status, ...filters }: DayFilters, page: number, limit: number): Promise<ServerPage<ShiftLog>> => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  Object.entries({ ...filters, id: shiftId, dayStatus: status }).forEach(([key, value]) => value && query.set(key, value));
  return toServerPage<ShiftLog>(await apiRequest<unknown>(`/identity/sessions?${query}`), 'sessions');
};

const EXPORT_PAGE_SIZE = 100; // the most the server returns in one answer

/** Every shift of the days that match, for the CSV. Refuses instead of giving half a file. */
export const fetchAllShifts = async (filters: DayFilters, maxRows: number): Promise<ShiftLog[]> => {
  const all: ShiftLog[] = [];
  for (let page = 1; ; page += 1) {
    const { items, total } = await fetchShiftsPage(filters, page, EXPORT_PAGE_SIZE);
    if (total > maxRows) {
      throw new Error(`Too many shifts to export (${total.toLocaleString()}, limit ${maxRows.toLocaleString()}). Choose a shorter date range.`);
    }
    all.push(...items);
    if (items.length < EXPORT_PAGE_SIZE) return all;
  }
};

export const fetchCashMovements = async (shiftId: string): Promise<CashMovement[]> => {
  const data = await apiRequest<{ movements: CashMovement[] }>(`/identity/sessions/${shiftId}/cash-movements`);
  return data.movements ?? [];
};
