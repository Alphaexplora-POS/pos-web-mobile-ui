import { apiRequest } from '../../../shared/models/apiClient';
import { queryClient } from '../../../shared/models/queryClient';
import { SERVER_PAGE_SIZE, toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';
import { invalidateInventoryCache } from './inventoryApi';
import type { Transfer, TransferBranch, TransferInput, TransferStatus } from './transferTypes';

export const TRANSFERS_KEY = 'stock-transfers';

/** Sending, receiving and cancelling move stock, so every list with stock in it is old now. */
const stockMoved = (): void => {
  invalidateInventoryCache();
  ['inventory-products', 'inventory-audit', 'inventory-batches', 'skus'].forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
};

export const fetchTransfersPage = async (
  page: number,
  filters: { status?: TransferStatus; branchId?: string },
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<Transfer>> => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (filters.status) params.set('status', filters.status);
  if (filters.branchId) params.set('branchId', filters.branchId);
  return toServerPage<Transfer>(await apiRequest<{ transfers: Transfer[] }>(`/inventory/transfers?${params.toString()}`), 'transfers');
};

export const fetchTransfer = (id: string): Promise<Transfer> => apiRequest<Transfer>(`/inventory/transfers/${id}`);

/** Every active branch of the business: a manager may send to a branch they do not manage. */
export const fetchTransferBranches = async (): Promise<TransferBranch[]> => {
  const data = await apiRequest<TransferBranch[] | { branches: TransferBranch[] }>('/inventory/transfers/branches');
  return Array.isArray(data) ? data : data.branches ?? [];
};

/** Saves a draft. It changes no stock. */
export const saveTransfer = (input: TransferInput, id?: string): Promise<Transfer> =>
  apiRequest<Transfer>(`/inventory/transfers${id ? `/${id}` : ''}`, { method: id ? 'PATCH' : 'POST', body: JSON.stringify(input) });

export const sendTransfer = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/inventory/transfers/${id}/send`, { method: 'POST' });
  stockMoved();
};

export const receiveTransfer = async (id: string, items: { id: string; receivedQty: number }[], note?: string): Promise<void> => {
  await apiRequest<unknown>(`/inventory/transfers/${id}/receive`, { method: 'POST', body: JSON.stringify({ items, note }) });
  stockMoved();
};

export const cancelTransfer = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/inventory/transfers/${id}/cancel`, { method: 'POST' });
  stockMoved();
};
