export type StockOrigin = 'automatic' | 'manual';

export interface InventoryItem {
  id: string;
  productId: string;
  productVariantId: string;
  productName: string;
  variantLabel: string;
  variantSku: string;
  branchId: string;
  branchName: string;
  quantity: number;
  origin: StockOrigin;
}

/** Which stock log entries to show; 'all' is both groups. */
export type AuditLogType = 'manual' | 'sales' | 'all';

export interface InventoryAuditLog {
  id: string;
  productName: string;
  /** Size and color, or '' for a product without them. */
  variantLabel: string;
  variantSku: string;
  branchName: string;
  action: string;
  /** Signed: +50 added, -2 taken out. */
  quantityChange: number;
  quantityBefore: number;
  quantityAfter: number;
  reasonLabel: string;
  notes: string | null;
  /** Which batches it moved, e.g. "L-204, expires Dec 31, 2027". */
  batches: string[];
  performedBy: string;
  performedByName: string;
  timestamp: string;
  /** What caused it, e.g. "Sale 3f0c…"; '' for a change by hand. */
  reference: string;
}

export type InventoryAdjustAction = 'stock_in' | 'stock_out' | 'adjustment';

export interface InventoryAdjustInput {
  branchId: string;
  productId: string;
  productVariantId?: string;
  action: InventoryAdjustAction;
  quantity: number;
  unitCost?: number;
  reasonId: string;
  notes?: string;
  performedBy: string;
}

export interface InventoryFilters {
  type?: AuditLogType;
  branchId?: string;
  productId?: string;
  /** YYYY-MM-DD, Manila days, both included. */
  dateFrom?: string;
  dateTo?: string;
}

export type StockLevel = 'ok' | 'low' | 'out';

/** One product in the Global Inventory list, with stock totals over the selected branch(es). */
export interface InventoryProduct {
  id: string;
  name: string;
  imageUrl: string | null;
  basePrice: number | null;
  isActive: boolean;
  categoryName: string;
  variantCount: number;
  totalQuantity: number;
  outOfStockCount: number;
  lowStockCount: number;
}

export interface VariantBranchStock {
  branchId: string;
  branchName: string;
  quantity: number;
  /** Time to order when the stock is down to this. 0 = not set. */
  reorderPoint: number;
}

export interface InventoryVariant {
  id: string;
  productId: string;
  sku: string;
  label: string;
  imageUrl: string | null;
  isActive: boolean;
  stocks: VariantBranchStock[];
  totalQuantity: number;
}

export interface InventoryProductDetail extends Omit<InventoryProduct, 'variantCount' | 'totalQuantity' | 'outOfStockCount' | 'lowStockCount'> {
  /** Stock coming in needs an expiry date. */
  trackExpiry: boolean;
  variants: InventoryVariant[];
}

export interface ProductVariantStock {
  branches: { id: string; name: string }[];
  products: InventoryProductDetail[];
}

/** The same reorder points for each of these branches. */
export interface ReorderPointsInput {
  branchIds: string[];
  items: { productVariantId: string; reorderPoint: number }[];
}

export interface InventoryBulkAdjustInput {
  branchId: string;
  action: InventoryAdjustAction;
  reasonId: string;
  notes?: string;
  items: { productVariantId: string; quantity: number; batchNumber?: string; expiryDate?: string }[];
}

export type BatchStatus = 'all' | 'expired' | 'soon';

/** Part of a branch's stock that expires on one day. */
export interface InventoryBatch {
  id: string;
  branchId: string;
  branchName: string;
  productVariantId: string;
  productName: string;
  genericName?: string;
  variantLabel: string;
  sku: string;
  batchNumber: string;
  /** YYYY-MM-DD */
  expiryDate: string;
  quantity: number;
  /** Negative when it is already expired. */
  daysLeft: number;
}

export interface BatchCounts {
  all: number;
  expired: number;
  soon: number;
}

export interface RemoveBatchInput {
  batch: InventoryBatch;
  quantity: number;
  reasonId: string;
}
