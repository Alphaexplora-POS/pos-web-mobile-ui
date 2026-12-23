import { apiRequest, invalidateCache } from '../../../shared/models/apiClient';
import { queryClient } from '../../../shared/models/queryClient';
import { SERVER_PAGE_SIZE, toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';
import { invalidateInventoryCache } from '../../inventory/models/inventoryApi';
import { invalidateProductCaches } from '../../products/models/productsApi';
import type {
  CreatePurchaseOrderInput,
  PurchaseOrderDetail,
  PurchaseOrderFilters,
  PurchaseOrderStatus,
  PurchaseOrderSummary,
  ReceiveLine,
  VariantOption,
} from './purchaseOrderTypes';

export const PURCHASE_ORDERS_KEY = 'purchase-orders';

const invalidatePurchaseOrders = (): void => {
  invalidateCache('GET /purchase-orders');
  void queryClient.invalidateQueries({ queryKey: [PURCHASE_ORDERS_KEY] });
};

const statusParam = (view: PurchaseOrderFilters['view']): string | undefined => {
  if (view === 'open') return 'pending,partially_received';
  if (view === 'received') return 'received';
  return undefined;
};

export const fetchPurchaseOrdersPage = async (
  page: number,
  filters: PurchaseOrderFilters,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<PurchaseOrderSummary>> => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  const status = statusParam(filters.view);
  if (status) params.set('status', status);
  if (filters.branchId) params.set('branch_id', filters.branchId);
  const data = await apiRequest<{ purchaseOrders: PurchaseOrderSummary[] }>(`/purchase-orders?${params.toString()}`);
  return toServerPage<PurchaseOrderSummary>(data, 'purchaseOrders');
};

export const fetchPurchaseOrder = (id: string): Promise<PurchaseOrderDetail> =>
  apiRequest<PurchaseOrderDetail>(`/purchase-orders/${id}`);

// 4.1 POST /api/purchase-orders
export const createPurchaseOrder = async (
  input: CreatePurchaseOrderInput,
): Promise<{ purchaseOrderId: string; status: PurchaseOrderStatus }> => {
  const data = await apiRequest<{ purchaseOrderId: string; status: PurchaseOrderStatus }>('/purchase-orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  invalidatePurchaseOrders();
  return data;
};

// 4.2 PATCH /api/purchase-orders/:id/receive
export const receivePurchaseOrder = async (
  id: string,
  items: ReceiveLine[],
): Promise<{ purchaseOrderId: string; status: PurchaseOrderStatus }> => {
  const data = await apiRequest<{ purchaseOrderId: string; status: PurchaseOrderStatus }>(`/purchase-orders/${id}/receive`, {
    method: 'PATCH',
    body: JSON.stringify({ items }),
  });
  invalidatePurchaseOrders();
  // Receiving changes stock and the variants' average cost.
  invalidateInventoryCache();
  invalidateProductCaches();
  return data;
};

/** Everything that can go on an order: all active variants, plus products with no variant yet. */
export const fetchVariantOptions = async (): Promise<VariantOption[]> => {
  const data = await apiRequest<{ options: { productVariantId: string | null; productId: string; label: string; packs?: VariantOption['packs'] }[] }>(
    '/purchase-orders/options',
  );
  return (data.options ?? []).map((o) => ({ ...o, packs: o.packs ?? [], key: o.productVariantId ?? `product:${o.productId}` }));
};
