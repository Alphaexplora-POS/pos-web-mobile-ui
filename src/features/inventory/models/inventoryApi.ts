import { formatExpiry } from '../../../shared/utils/formatExpiry';
import type {
  BatchCounts,
  BatchStatus,
  InventoryAdjustInput,
  InventoryAuditLog,
  InventoryBatch,
  InventoryBulkAdjustInput,
  InventoryFilters,
  InventoryItem,
  InventoryProduct,
  ProductVariantStock,
  RemoveBatchInput,
  ReorderPointsInput,
} from './inventoryTypes';
import { apiRequest, invalidateCache } from '../../../shared/models/apiClient';
import { queryClient } from '../../../shared/models/queryClient';
import { SKUS_KEY } from '../../products/models/productsApi';
import { SERVER_PAGE_SIZE, toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';

const CACHE_OPTIONS = { cache: true as const, cacheTtlMs: 60_000 };

export const invalidateInventoryCache = (): void => {
  void queryClient.invalidateQueries({ queryKey: [SKUS_KEY] }); // a new transfer shows stock too
  invalidateCache('GET /inventory');
};

interface RawStockRow {
  id: string;
  branch_id: string;
  product_variant_id: string;
  product_sku: string;
  quantity: number;
  reorder_point: number | null;
  updated_at: string;
  branch_name?: string | null;
  /** Its attribute values; null when it has none. */
  label?: string | null;
  product_id?: string | null;
  product_name?: string | null;
}

const toInventoryItem = (raw: RawStockRow): InventoryItem => ({
  id: raw.id,
  productId: raw.product_id ?? '',
  productVariantId: raw.product_variant_id,
  productName: raw.product_name ?? raw.product_sku,
  variantLabel: raw.label ?? '',
  variantSku: raw.product_sku,
  branchId: raw.branch_id,
  branchName: raw.branch_name ?? '',
  quantity: raw.quantity,
  origin: 'manual',
});

interface RawAuditLog {
  id: string;
  branch_id: string;
  product_variant_id: string;
  product_sku: string;
  action: string;
  quantity_change: number;
  quantity_before: number;
  quantity_after: number;
  reason_label: string;
  notes: string | null;
  performed_by: string;
  performed_by_name: string;
  created_at: string;
  batches?: { batchNumber: string; expiryDate: string }[] | null;
  branch_name?: string | null;
  product_name?: string | null;
  variantLabel?: string | null;
  hasOptions?: boolean;
  referenceType?: string | null;
  referenceId?: string | null;
}

const batchText = (b: { batchNumber: string; expiryDate: string }): string =>
  [b.batchNumber, `expires ${formatExpiry(b.expiryDate)}`].filter(Boolean).join(', ');

const ACTION_LABELS: Record<string, string> = {
  stock_in: 'Stock In',
  stock_out: 'Stock Out',
  adjustment: 'Set Quantity',
  sale: 'Sale',
  void: 'Voided sale',
  restock: 'Returned to stock',
  writeoff: 'Written off (refund)',
  transfer_out: 'Transfer out',
  transfer_in: 'Transfer in',
};

const REFERENCE_LABELS: Record<string, string> = {
  transaction: 'Sale',
  refund: 'Refund',
  purchase_order: 'Purchase order',
  stock_transfer: 'Transfer',
};

const toAuditLog = (raw: RawAuditLog): InventoryAuditLog => ({
  id: raw.id,
  productName: raw.product_name ?? raw.product_sku,
  variantLabel: raw.hasOptions ? raw.variantLabel ?? '' : '',
  variantSku: raw.product_sku,
  branchName: raw.branch_name ?? '',
  action: ACTION_LABELS[raw.action] ?? raw.action,
  quantityChange: raw.quantity_change,
  quantityBefore: raw.quantity_before,
  quantityAfter: raw.quantity_after,
  reasonLabel: raw.reason_label ?? '',
  notes: raw.notes ?? null,
  batches: (raw.batches ?? []).map(batchText),
  performedBy: raw.performed_by,
  performedByName: raw.performed_by_name ?? '',
  timestamp: raw.created_at,
  reference: raw.referenceType
    ? `${REFERENCE_LABELS[raw.referenceType] ?? raw.referenceType} ${raw.referenceId ?? ''}`.trim()
    : '',
});

export const adjustInventory = async (input: InventoryAdjustInput): Promise<InventoryItem> => {
  const data = await apiRequest<{ productVariantId: string; quantity: number; auditLogId: string }>(
    '/inventory/adjust',
    {
      method: 'POST',
      body: JSON.stringify({
        branchId: input.branchId,
        productId: input.productId,
        productVariantId: input.productVariantId,
        action: input.action,
        quantity: input.quantity,
        unitCost: input.unitCost,
        reasonId: input.reasonId,
        notes: input.notes,
        performedBy: input.performedBy,
      }),
    },
  );
  invalidateCache('GET /inventory');
  return {
    id: data.auditLogId,
    productId: '',
    productVariantId: data.productVariantId,
    productName: '',
    variantLabel: '',
    variantSku: '',
    branchId: input.branchId,
    branchName: '',
    quantity: data.quantity,
    origin: 'manual',
  };
};

export const fetchCombinedInventory = async (): Promise<InventoryItem[]> => {
  const data = await apiRequest<{ inventory: RawStockRow[] }>('/inventory?scope=global&limit=100', CACHE_OPTIONS);
  return (data.inventory ?? []).map(toInventoryItem);
};

export const fetchInventoryPage = async (
  page: number,
  branchId?: string,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<InventoryItem>> => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (branchId) {
    params.set('branchId', branchId);
  } else {
    params.set('scope', 'global');
  }
  const data = await apiRequest<{ inventory: RawStockRow[] }>(`/inventory?${params.toString()}`);
  const inventory = (data.inventory ?? []).map(toInventoryItem);
  return toServerPage<InventoryItem>({ ...data, inventory }, 'inventory');
};

export const fetchInventoryAuditLogsPage = async (
  page: number,
  filters?: InventoryFilters,
  limit: number = SERVER_PAGE_SIZE,
  sortDirection: 'asc' | 'desc' = 'desc',
): Promise<ServerPage<InventoryAuditLog>> => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortDirection,
  });
  if (filters?.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters?.branchId) params.set('branchId', filters.branchId);
  if (filters?.productId) params.set('productVariantId', filters.productId);
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom);
  if (filters?.dateTo) params.set('dateTo', filters.dateTo);
  const data = await apiRequest<{ auditLogs: RawAuditLog[] }>(
    `/inventory/audit-logs?${params.toString()}`,
  );
  const auditLogs = (data.auditLogs ?? []).map(toAuditLog);
  return toServerPage<InventoryAuditLog>({ ...data, auditLogs }, 'auditLogs');
};

const EXPORT_PAGE_SIZE = 500; // the API's maximum for the stock log

/**
 * Every log row the filters match, newest first. Read from the oldest up, so a sale made while this runs lands
 * after the last page instead of moving the pages; it is then left out.
 */
export const fetchAllAuditLogs = async (filters: InventoryFilters, maxRows: number): Promise<InventoryAuditLog[]> => {
  const all: InventoryAuditLog[] = [];
  let total = 0;
  for (let page = 1; ; page += 1) {
    const result = await fetchInventoryAuditLogsPage(page, filters, EXPORT_PAGE_SIZE, 'asc');
    if (page === 1) total = result.total;
    if (total > maxRows) {
      throw new Error(
        `Too many stock changes for one file (${total.toLocaleString()}, limit ${maxRows.toLocaleString()}). Choose fewer days or one branch.`,
      );
    }
    all.push(...result.items);
    if (result.items.length === 0 || all.length >= total) break;
  }
  return all.slice(0, total).reverse();
};

export const fetchBranchInventory = async (branchId: string): Promise<InventoryItem[]> => {
  const data = await apiRequest<{ inventory: RawStockRow[] }>(
    `/inventory?branchId=${encodeURIComponent(branchId)}&limit=100`,
    CACHE_OPTIONS,
  );
  return (data.inventory ?? []).map(toInventoryItem);
};

export const fetchInventoryAuditLogs = async (filters?: InventoryFilters): Promise<InventoryAuditLog[]> => {
  const params = new URLSearchParams();
  params.set('limit', '100');
  if (filters?.branchId) params.set('branchId', filters.branchId);
  if (filters?.productId) params.set('productVariantId', filters.productId);
  const qs = params.toString();
  const data = await apiRequest<{ auditLogs: RawAuditLog[] }>(
    `/inventory/audit-logs${qs ? `?${qs}` : ''}`,
    CACHE_OPTIONS,
  );
  return (data.auditLogs ?? []).map(toAuditLog);
};


interface RawInventoryProduct {
  id: string;
  name: string;
  image_url: string | null;
  base_price: number | null;
  is_active: boolean;
  category_name: string | null;
  variant_count: number;
  total_quantity: number;
  out_of_stock_count: number;
  low_stock_count: number;
}

const toInventoryProduct = (raw: RawInventoryProduct): InventoryProduct => ({
  id: raw.id,
  name: raw.name,
  imageUrl: raw.image_url ?? null,
  basePrice: raw.base_price == null ? null : Number(raw.base_price),
  isActive: raw.is_active,
  categoryName: raw.category_name ?? 'No category',
  variantCount: Number(raw.variant_count ?? 0),
  totalQuantity: Number(raw.total_quantity ?? 0),
  outOfStockCount: Number(raw.out_of_stock_count ?? 0),
  lowStockCount: Number(raw.low_stock_count ?? 0),
});

/** Per-product stock list; no branchId = every branch the user may see, combined. */
export const fetchInventoryProductsPage = async (
  page: number,
  branchId?: string,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<InventoryProduct>> => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (branchId) params.set('branchId', branchId);
  const data = await apiRequest<{ products: RawInventoryProduct[] }>(`/inventory/products?${params.toString()}`);
  const products = (data.products ?? []).map(toInventoryProduct);
  return toServerPage<InventoryProduct>({ ...data, products }, 'products');
};

interface RawVariantStock {
  branches: { id: string; name: string }[];
  products: (Omit<RawInventoryProduct, 'variant_count' | 'total_quantity' | 'out_of_stock_count' | 'low_stock_count'> & {
    track_expiry?: boolean;
    variants: {
      id: string;
      product_id: string;
      sku: string;
      label: string | null;
      image_url: string | null;
      is_active: boolean;
      total_quantity: number;
      stocks: { branch_id: string; branch_name: string; quantity: number; reorder_point?: number }[];
    }[];
  })[];
}

/** Variants of the given products with per-branch stock. */
export const fetchProductVariantStock = async (
  productIds: string[],
  branchId?: string,
): Promise<ProductVariantStock> => {
  const params = new URLSearchParams({ productIds: productIds.join(',') });
  if (branchId) params.set('branchId', branchId);
  const data = await apiRequest<RawVariantStock>(`/inventory/products/variants?${params.toString()}`);
  return {
    branches: data.branches ?? [],
    products: (data.products ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      imageUrl: p.image_url ?? null,
      basePrice: p.base_price == null ? null : Number(p.base_price),
      isActive: p.is_active,
      categoryName: p.category_name ?? 'No category',
      trackExpiry: p.track_expiry ?? false,
      variants: p.variants.map((v) => ({
        id: v.id,
        productId: v.product_id,
        sku: v.sku,
        label: v.label || 'Default',
        imageUrl: v.image_url ?? null,
        isActive: v.is_active,
        totalQuantity: Number(v.total_quantity ?? 0),
        stocks: v.stocks.map((s) => ({ branchId: s.branch_id, branchName: s.branch_name, quantity: Number(s.quantity), reorderPoint: s.reorder_point ?? 0 })),
      })),
    })),
  };
};

interface RawBatch {
  id: string;
  branch_id: string;
  branch_name: string;
  product_variant_id: string;
  sku: string;
  label: string | null;
  product_name: string;
  generic_name: string | null;
  batch_number: string;
  expiry_date: string;
  quantity: number;
  days_left: number;
}

const toBatch = (raw: RawBatch): InventoryBatch => ({
  id: raw.id,
  branchId: raw.branch_id,
  branchName: raw.branch_name,
  productVariantId: raw.product_variant_id,
  productName: raw.product_name,
  genericName: raw.generic_name ?? undefined,
  variantLabel: raw.label ?? '',
  sku: raw.sku,
  batchNumber: raw.batch_number,
  expiryDate: raw.expiry_date,
  quantity: raw.quantity,
  daysLeft: raw.days_left,
});

/** Batches that still have stock, the earliest expiry first. "Soon" is within the next 90 days. */
export const fetchBatchesPage = async (
  page: number,
  status: BatchStatus,
  branchId?: string,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<InventoryBatch>> => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), status });
  if (branchId) params.set('branchId', branchId);
  const data = await apiRequest<{ batches: RawBatch[] }>(`/inventory/batches?${params.toString()}`);
  return toServerPage<InventoryBatch>({ ...data, batches: (data.batches ?? []).map(toBatch) }, 'batches');
};

export const fetchBatchCounts = async (branchId?: string): Promise<BatchCounts> => {
  const params = new URLSearchParams({ limit: '1' });
  if (branchId) params.set('branchId', branchId);
  return (await apiRequest<{ counts: BatchCounts }>(`/inventory/batches?${params.toString()}`)).counts;
};

/** Takes stock out of one batch, for example what expired. */
export const removeFromBatch = async ({ batch, quantity, reasonId }: RemoveBatchInput): Promise<void> => {
  await apiRequest<unknown>('/inventory/adjust', {
    method: 'POST',
    body: JSON.stringify({
      branchId: batch.branchId, productVariantId: batch.productVariantId, batchId: batch.id, action: 'stock_out', quantity, reasonId,
    }),
  });
  invalidateInventoryCache();
};

export const saveReorderPoints = async (input: ReorderPointsInput): Promise<void> => {
  await apiRequest<unknown>('/inventory/reorder-points', { method: 'PUT', body: JSON.stringify(input) });
  invalidateInventoryCache();
  void queryClient.invalidateQueries({ queryKey: ['analytics', 'dashboard'] }); // it lists what is low
};

/** All-or-nothing bulk adjustment for one branch. */
export const bulkAdjustInventory = async (input: InventoryBulkAdjustInput): Promise<void> => {
  await apiRequest<unknown>('/inventory/adjust/bulk', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  invalidateInventoryCache();
};
